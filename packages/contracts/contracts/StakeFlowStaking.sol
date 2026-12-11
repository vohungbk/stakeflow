// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title StakeFlowStaking
/// @notice Single-pool staking with a fixed reward rate paid from a funded budget.
/// @dev Testnet only. Not audited. Specification: docs/architecture/smart-contract-spec.md
///      Both tokens must be plain ERC-20 tokens. Fee-on-transfer and rebasing tokens
///      are not supported.
contract StakeFlowStaking is Ownable2Step, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    /// @dev Scale of the reward-per-token accumulator.
    uint256 private constant PRECISION = 1e18;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardToken;
    /// @notice Reward token units released per second to the whole pool.
    uint256 public immutable rewardRate;

    uint256 public totalStaked;
    mapping(address account => uint256) public stakedBalance;

    /// @dev Funded rewards that were not yet released at lastUpdateTime.
    uint256 private _rewardBudget;
    uint256 private _rewardPerTokenStored;
    uint256 private _lastUpdateTime;
    mapping(address account => uint256) private _rewardPerTokenPaid;
    mapping(address account => uint256) private _accruedRewards;

    event Staked(address indexed account, uint256 amount);
    event Unstaked(address indexed account, uint256 amount);
    event RewardsClaimed(address indexed account, uint256 amount);
    event RewardsFunded(address indexed account, uint256 amount);

    error ZeroAddress();
    error IdenticalTokens();
    error InvalidRewardRate();
    error ZeroAmount();
    error InsufficientStake(uint256 requested, uint256 available);
    error NoRewards();
    error OwnershipCannotBeRenounced();

    constructor(
        IERC20 stakingToken_,
        IERC20 rewardToken_,
        uint256 rewardRate_,
        address initialOwner
    ) Ownable(initialOwner) {
        if (address(stakingToken_) == address(0) || address(rewardToken_) == address(0)) {
            revert ZeroAddress();
        }
        if (address(stakingToken_) == address(rewardToken_)) revert IdenticalTokens();
        // The upper bound keeps elapsed * rewardRate from overflowing.
        if (rewardRate_ == 0 || rewardRate_ > type(uint128).max) revert InvalidRewardRate();
        stakingToken = stakingToken_;
        rewardToken = rewardToken_;
        rewardRate = rewardRate_;
        _lastUpdateTime = block.timestamp;
    }

    // ---------------------------------------------------------------- Users

    /// @notice Deposits staking tokens. Requires a prior ERC-20 approval.
    function stake(uint256 amount) external nonReentrant whenNotPaused {
        if (amount == 0) revert ZeroAmount();
        _updateRewards(msg.sender);

        stakedBalance[msg.sender] += amount;
        totalStaked += amount;
        emit Staked(msg.sender, amount);

        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
    }

    /// @notice Withdraws staked tokens. Works while paused.
    function unstake(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        uint256 balance = stakedBalance[msg.sender];
        if (amount > balance) revert InsufficientStake(amount, balance);
        _updateRewards(msg.sender);

        stakedBalance[msg.sender] = balance - amount;
        totalStaked -= amount;
        emit Unstaked(msg.sender, amount);

        stakingToken.safeTransfer(msg.sender, amount);
    }

    /// @notice Sends all pending rewards to the caller. Works while paused.
    function claimRewards() external nonReentrant {
        _updateRewards(msg.sender);
        uint256 amount = _accruedRewards[msg.sender];
        if (amount == 0) revert NoRewards();

        _accruedRewards[msg.sender] = 0;
        emit RewardsClaimed(msg.sender, amount);

        rewardToken.safeTransfer(msg.sender, amount);
    }

    // ---------------------------------------------------------------- Admin

    /// @notice Adds reward tokens to the budget. Requires a prior ERC-20 approval.
    /// @dev Tokens sent with a plain transfer are not counted and cannot be recovered.
    function fundRewards(uint256 amount) external nonReentrant onlyOwner {
        if (amount == 0) revert ZeroAmount();
        // Settle first, so the new funds do not pay for time that already passed.
        _updatePool();

        _rewardBudget += amount;
        emit RewardsFunded(msg.sender, amount);

        rewardToken.safeTransferFrom(msg.sender, address(this), amount);
    }

    /// @notice Blocks new stakes. Unstake, claim and funding stay available.
    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Disabled. The pool must always have an admin.
    function renounceOwnership() public view override onlyOwner {
        revert OwnershipCannotBeRenounced();
    }

    // ---------------------------------------------------------------- Views

    /// @notice Rewards the account can claim now.
    function pendingRewards(address account) external view returns (uint256) {
        (uint256 rewardPerToken, ) = _accrual();
        return _earned(account, rewardPerToken);
    }

    /// @notice Funded rewards that are not yet released to stakers.
    function availableRewards() external view returns (uint256) {
        (, uint256 released) = _accrual();
        return _rewardBudget - released;
    }

    // ------------------------------------------------------------- Internal

    /// @dev Nothing is released while nobody stakes, so the budget is kept for later.
    function _accrual() private view returns (uint256 rewardPerToken, uint256 released) {
        if (totalStaked == 0) return (_rewardPerTokenStored, 0);

        released = Math.min((block.timestamp - _lastUpdateTime) * rewardRate, _rewardBudget);
        // Rounds down. The remainder stays in the contract.
        rewardPerToken = _rewardPerTokenStored + Math.mulDiv(released, PRECISION, totalStaked);
    }

    function _earned(address account, uint256 rewardPerToken) private view returns (uint256) {
        return
            _accruedRewards[account] +
            Math.mulDiv(
                stakedBalance[account],
                rewardPerToken - _rewardPerTokenPaid[account],
                PRECISION
            );
    }

    function _updatePool() private {
        (uint256 rewardPerToken, uint256 released) = _accrual();
        _rewardPerTokenStored = rewardPerToken;
        _rewardBudget -= released;
        _lastUpdateTime = block.timestamp;
    }

    function _updateRewards(address account) private {
        _updatePool();
        _accruedRewards[account] = _earned(account, _rewardPerTokenStored);
        _rewardPerTokenPaid[account] = _rewardPerTokenStored;
    }
}
