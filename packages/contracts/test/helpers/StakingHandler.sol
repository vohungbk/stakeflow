// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {Test} from "forge-std/Test.sol";
import {StakeFlowStaking} from "../../contracts/StakeFlowStaking.sol";
import {MockERC20} from "../../contracts/mocks/MockERC20.sol";

/// @dev Drives random valid actions and records what the invariants need.
///      An action that must fail is attempted too, and a success is recorded as a violation.
contract StakingHandler is Test {
    uint256 private constant MAX_AMOUNT = 1_000 ether;

    StakeFlowStaking private immutable staking;
    MockERC20 private immutable stakingToken;
    MockERC20 private immutable rewardToken;
    address private immutable owner;

    address[3] public users = [makeAddr("alice"), makeAddr("bob"), makeAddr("carol")];

    mapping(address user => uint256) public deposited;
    mapping(address user => uint256) public withdrawn;
    uint256 public funded;
    uint256 public claimed;
    /// @dev Seconds that passed while somebody had a stake.
    uint256 public stakedSeconds;

    uint256 public stakes;
    uint256 public unstakes;
    uint256 public claims;
    uint256 public fundings;

    bool public excessUnstakeSucceeded;
    bool public pausedStakeSucceeded;
    bool public accruedAfterExhaustion;

    constructor(StakeFlowStaking staking_, address owner_) {
        staking = staking_;
        owner = owner_;
        stakingToken = MockERC20(address(staking_.stakingToken()));
        rewardToken = MockERC20(address(staking_.rewardToken()));
    }

    function stake(uint256 userSeed, uint256 amount) external {
        address user = _user(userSeed);
        amount = bound(amount, 1, MAX_AMOUNT);
        stakingToken.mint(user, amount);
        vm.prank(user);
        stakingToken.approve(address(staking), amount);

        if (staking.paused()) {
            vm.prank(user);
            try staking.stake(amount) {
                pausedStakeSucceeded = true;
            } catch {}
            // Take the unused tokens out, so balances stay comparable.
            vm.prank(user);
            assertTrue(stakingToken.transfer(address(0xdead), amount));
            return;
        }

        vm.prank(user);
        staking.stake(amount);
        deposited[user] += amount;
        stakes++;
    }

    function unstake(uint256 userSeed, uint256 amount) external {
        address user = _user(userSeed);
        uint256 balance = staking.stakedBalance(user);
        if (balance == 0) return;
        amount = bound(amount, 1, balance);

        vm.prank(user);
        staking.unstake(amount);
        withdrawn[user] += amount;
        unstakes++;
    }

    function unstakeTooMuch(uint256 userSeed, uint256 excess) external {
        address user = _user(userSeed);
        uint256 amount = staking.stakedBalance(user) + bound(excess, 1, MAX_AMOUNT);

        vm.prank(user);
        try staking.unstake(amount) {
            excessUnstakeSucceeded = true;
        } catch {}
    }

    function claim(uint256 userSeed) external {
        address user = _user(userSeed);
        uint256 pending = staking.pendingRewards(user);
        if (pending == 0) return;

        vm.prank(user);
        staking.claimRewards();
        claimed += pending;
        claims++;
    }

    function fund(uint256 amount) external {
        amount = bound(amount, 1, MAX_AMOUNT);
        rewardToken.mint(owner, amount);
        vm.startPrank(owner);
        rewardToken.approve(address(staking), amount);
        staking.fundRewards(amount);
        vm.stopPrank();
        funded += amount;
        fundings++;
    }

    function togglePause() external {
        bool paused = staking.paused();
        vm.prank(owner);
        if (paused) staking.unpause();
        else staking.pause();
    }

    function passTime(uint256 elapsed) external {
        elapsed = bound(elapsed, 1, 7 days);
        bool exhausted = staking.availableRewards() == 0;
        uint256 pendingBefore = totalPending();

        skip(elapsed);

        if (staking.totalStaked() > 0) stakedSeconds += elapsed;
        if (exhausted && totalPending() != pendingBefore) accruedAfterExhaustion = true;
    }

    function totalPending() public view returns (uint256 total) {
        for (uint256 i = 0; i < users.length; i++) {
            total += staking.pendingRewards(users[i]);
        }
    }

    function _user(uint256 seed) private view returns (address) {
        return users[seed % users.length];
    }
}
