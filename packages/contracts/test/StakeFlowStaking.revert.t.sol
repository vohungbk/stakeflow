// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {StakeFlowStaking} from "../contracts/StakeFlowStaking.sol";
import {ReentrantToken} from "./helpers/ReentrantToken.sol";
import {StakingTest} from "./helpers/StakingTest.sol";

/// @dev Reverts and boundary values.
contract StakeFlowStakingRevertTest is StakingTest {
    // ----------------------------------------------------------- Constructor

    function test_RevertWhen_ATokenIsTheZeroAddress() public {
        vm.expectRevert(StakeFlowStaking.ZeroAddress.selector);
        new StakeFlowStaking(IERC20(address(0)), rewardToken, RATE, owner);

        vm.expectRevert(StakeFlowStaking.ZeroAddress.selector);
        new StakeFlowStaking(stakingToken, IERC20(address(0)), RATE, owner);
    }

    function test_RevertWhen_TheTokensAreIdentical() public {
        vm.expectRevert(StakeFlowStaking.IdenticalTokens.selector);
        new StakeFlowStaking(stakingToken, stakingToken, RATE, owner);
    }

    function test_RevertWhen_TheRateIsOutOfRange() public {
        vm.expectRevert(StakeFlowStaking.InvalidRewardRate.selector);
        new StakeFlowStaking(stakingToken, rewardToken, 0, owner);

        vm.expectRevert(StakeFlowStaking.InvalidRewardRate.selector);
        new StakeFlowStaking(stakingToken, rewardToken, uint256(type(uint128).max) + 1, owner);
    }

    function test_RevertWhen_TheOwnerIsTheZeroAddress() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableInvalidOwner.selector, address(0)));
        new StakeFlowStaking(stakingToken, rewardToken, RATE, address(0));
    }

    // --------------------------------------------------------- Zero amounts

    function test_RevertWhen_AnAmountIsZero() public {
        vm.expectRevert(StakeFlowStaking.ZeroAmount.selector);
        staking.stake(0);

        vm.expectRevert(StakeFlowStaking.ZeroAmount.selector);
        staking.unstake(0);

        vm.expectRevert(StakeFlowStaking.ZeroAmount.selector);
        vm.prank(owner);
        staking.fundRewards(0);
    }

    // ------------------------------------------------- Balance and allowance

    function test_RevertWhen_StakingWithoutAllowance() public {
        _mint(stakingToken, alice, 1 ether);

        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientAllowance.selector,
                address(staking),
                0,
                1 ether
            )
        );
        vm.prank(alice);
        staking.stake(1 ether);
        assertEq(staking.totalStaked(), 0);
    }

    function test_RevertWhen_StakingMoreThanTheBalance() public {
        _mint(stakingToken, alice, 1 ether);
        vm.prank(alice);
        stakingToken.approve(address(staking), 2 ether);

        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientBalance.selector,
                alice,
                1 ether,
                2 ether
            )
        );
        vm.prank(alice);
        staking.stake(2 ether);
    }

    function test_RevertWhen_FundingWithoutAllowanceOrBalance() public {
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientAllowance.selector,
                address(staking),
                0,
                1 ether
            )
        );
        vm.prank(owner);
        staking.fundRewards(1 ether);

        vm.prank(owner);
        rewardToken.approve(address(staking), 1 ether);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientBalance.selector,
                owner,
                0,
                1 ether
            )
        );
        vm.prank(owner);
        staking.fundRewards(1 ether);
        assertEq(staking.availableRewards(), 0);
    }

    function test_RevertWhen_UnstakingMoreThanThePosition() public {
        _stake(alice, 10 ether);
        _stake(bob, 10 ether);

        vm.expectRevert(
            abi.encodeWithSelector(
                StakeFlowStaking.InsufficientStake.selector,
                10 ether + 1,
                10 ether
            )
        );
        vm.prank(alice);
        staking.unstake(10 ether + 1);
    }

    function test_RevertWhen_UnstakingWithoutAPosition() public {
        _stake(alice, 10 ether);

        vm.expectRevert(
            abi.encodeWithSelector(StakeFlowStaking.InsufficientStake.selector, 1, 0)
        );
        vm.prank(bob);
        staking.unstake(1);
    }

    // --------------------------------------------------------------- Rewards

    function test_RevertWhen_ClaimingWithAnEmptyBudget() public {
        _stake(alice, 10 ether);
        skip(1 days);

        vm.expectRevert(StakeFlowStaking.NoRewards.selector);
        vm.prank(alice);
        staking.claimRewards();
    }

    function test_RevertWhen_ClaimingTwiceInOneBlock() public {
        _fund(10 ether);
        _stake(alice, 10 ether);
        skip(100);
        _claim(alice);

        vm.expectRevert(StakeFlowStaking.NoRewards.selector);
        vm.prank(alice);
        staking.claimRewards();
    }

    function test_RevertWhen_ClaimingSomeoneElsesRewards() public {
        _fund(10 ether);
        _stake(alice, 10 ether);
        skip(100);

        vm.expectRevert(StakeFlowStaking.NoRewards.selector);
        vm.prank(bob);
        staking.claimRewards();
        assertEq(staking.pendingRewards(alice), 1 ether);
    }

    // ---------------------------------------------------------- Access control

    function test_RevertWhen_ANonOwnerCallsAnAdminFunction() public {
        bytes memory unauthorized = abi.encodeWithSelector(
            Ownable.OwnableUnauthorizedAccount.selector,
            alice
        );
        vm.startPrank(alice);

        vm.expectRevert(unauthorized);
        staking.fundRewards(1 ether);
        vm.expectRevert(unauthorized);
        staking.pause();
        vm.expectRevert(unauthorized);
        staking.unpause();
        vm.expectRevert(unauthorized);
        staking.transferOwnership(alice);
        vm.expectRevert(unauthorized);
        staking.renounceOwnership();
        vm.expectRevert(unauthorized);
        staking.acceptOwnership();

        vm.stopPrank();
    }

    function test_RevertWhen_TheOwnerRenounces() public {
        vm.expectRevert(StakeFlowStaking.OwnershipCannotBeRenounced.selector);
        vm.prank(owner);
        staking.renounceOwnership();
        assertEq(staking.owner(), owner);
    }

    // ----------------------------------------------------------------- Pause

    function test_RevertWhen_PauseStateDoesNotMatch() public {
        vm.startPrank(owner);

        vm.expectRevert(Pausable.ExpectedPause.selector);
        staking.unpause();

        staking.pause();
        vm.expectRevert(Pausable.EnforcedPause.selector);
        staking.pause();

        vm.stopPrank();
    }

    // ------------------------------------------------------------ Reentrancy

    function test_RevertWhen_StakingTokenReenters() public {
        ReentrantToken token = new ReentrantToken();
        staking = new StakeFlowStaking(token, rewardToken, RATE, owner);
        token.mint(alice, 2 ether);
        vm.prank(alice);
        token.approve(address(staking), 2 ether);

        token.arm(address(staking), abi.encodeCall(StakeFlowStaking.stake, (1 ether)));
        vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        vm.prank(alice);
        staking.stake(1 ether);
        token.arm(address(0), "");

        vm.prank(alice);
        staking.stake(1 ether);
        token.arm(address(staking), abi.encodeCall(StakeFlowStaking.unstake, (1 ether)));
        vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        vm.prank(alice);
        staking.unstake(1 ether);
        token.arm(address(0), "");
    }

    function test_RevertWhen_RewardTokenReenters() public {
        ReentrantToken token = new ReentrantToken();
        staking = new StakeFlowStaking(stakingToken, token, RATE, owner);
        token.mint(owner, 2 ether);
        vm.prank(owner);
        token.approve(address(staking), 2 ether);

        token.arm(address(staking), abi.encodeCall(StakeFlowStaking.fundRewards, (1 ether)));
        vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        vm.prank(owner);
        staking.fundRewards(1 ether);
        token.arm(address(0), "");

        vm.prank(owner);
        staking.fundRewards(1 ether);
        _stake(alice, 1 ether);
        skip(100);
        token.arm(address(staking), abi.encodeCall(StakeFlowStaking.claimRewards, ()));
        vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        vm.prank(alice);
        staking.claimRewards();
        token.arm(address(0), "");
    }

    // ------------------------------------------------------------ Boundaries

    function test_OneWeiPositionEarnsTheWholeRate() public {
        _fund(10 ether);
        _stake(alice, 1);
        skip(100);

        assertEq(staking.pendingRewards(alice), 1 ether);
        _unstake(alice, 1);
        assertEq(stakingToken.balanceOf(alice), 1);
    }

    function test_MaximumRateDoesNotOverflow() public {
        staking = new StakeFlowStaking(stakingToken, rewardToken, type(uint128).max, owner);
        _fund(1_000 ether);
        _stake(alice, 1);

        skip(365 days);

        assertEq(staking.pendingRewards(alice), 1_000 ether);
        _claim(alice);
        assertEq(rewardToken.balanceOf(alice), 1_000 ether);
    }

    /// @dev Known precision limit. When released * 1e18 is below totalStaked, the release
    ///      leaves the budget but credits nobody. It needs a very low rate.
    function test_ReleaseBelowThePrecisionIsLostAsDust() public {
        staking = new StakeFlowStaking(stakingToken, rewardToken, 1, owner);
        _fund(100);
        _stake(alice, 2 ether);

        skip(1);
        _stake(bob, 1); // settles the pool

        assertEq(staking.availableRewards(), 99);
        assertEq(staking.pendingRewards(alice), 0);
        assertEq(rewardToken.balanceOf(address(staking)), 100);
    }
}
