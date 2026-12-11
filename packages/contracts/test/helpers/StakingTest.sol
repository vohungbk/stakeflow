// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {Test} from "forge-std/Test.sol";
import {StakeFlowStaking} from "../../contracts/StakeFlowStaking.sol";
import {MockERC20} from "../../contracts/mocks/MockERC20.sol";

/// @dev Shared setup. One token wei per 1e-16 s keeps the expected values exact.
abstract contract StakingTest is Test {
    uint256 internal constant RATE = 0.01 ether;

    MockERC20 internal stakingToken;
    MockERC20 internal rewardToken;
    StakeFlowStaking internal staking;

    address internal owner = makeAddr("owner");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public virtual {
        stakingToken = new MockERC20("Stake", "STK");
        rewardToken = new MockERC20("Reward", "RWD");
        staking = new StakeFlowStaking(stakingToken, rewardToken, RATE, owner);
    }

    /// @dev The faucet is capped per call, so large amounts take several calls.
    function _mint(MockERC20 token, address to, uint256 amount) internal {
        uint256 maximum = token.MAX_MINT_PER_CALL();
        while (amount > maximum) {
            token.mint(to, maximum);
            amount -= maximum;
        }
        token.mint(to, amount);
    }

    function _mintAndApprove(MockERC20 token, address account, uint256 amount) internal {
        _mint(token, account, amount);
        vm.prank(account);
        token.approve(address(staking), amount);
    }

    function _stake(address account, uint256 amount) internal {
        _mintAndApprove(stakingToken, account, amount);
        vm.prank(account);
        staking.stake(amount);
    }

    function _unstake(address account, uint256 amount) internal {
        vm.prank(account);
        staking.unstake(amount);
    }

    function _claim(address account) internal {
        vm.prank(account);
        staking.claimRewards();
    }

    function _fund(uint256 amount) internal {
        _mintAndApprove(rewardToken, owner, amount);
        vm.prank(owner);
        staking.fundRewards(amount);
    }

    function _pause() internal {
        vm.prank(owner);
        staking.pause();
    }
}
