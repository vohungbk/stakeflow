// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {StakeFlowStaking} from "../contracts/StakeFlowStaking.sol";
import {StakingTest} from "./helpers/StakingTest.sol";

contract StakeFlowStakingUnitTest is StakingTest {
    // ------------------------------------------------------------ Deployment

    function test_ConstructorSetsConfiguration() public view {
        assertEq(address(staking.stakingToken()), address(stakingToken));
        assertEq(address(staking.rewardToken()), address(rewardToken));
        assertEq(staking.rewardRate(), RATE);
        assertEq(staking.owner(), owner);
        assertEq(staking.pendingOwner(), address(0));
        assertEq(staking.totalStaked(), 0);
        assertEq(staking.availableRewards(), 0);
        assertFalse(staking.paused());
    }

    function test_ConstructorEmitsOwnershipTransferred() public {
        vm.expectEmit();
        emit Ownable.OwnershipTransferred(address(0), owner);
        new StakeFlowStaking(stakingToken, rewardToken, RATE, owner);
    }

    // --------------------------------------------------------------- Staking

    function test_StakeMovesTokensAndUpdatesThePosition() public {
        _mintAndApprove(stakingToken, alice, 100 ether);

        vm.expectEmit(address(staking));
        emit StakeFlowStaking.Staked(alice, 100 ether);
        vm.prank(alice);
        staking.stake(100 ether);

        assertEq(staking.stakedBalance(alice), 100 ether);
        assertEq(staking.totalStaked(), 100 ether);
        assertEq(stakingToken.balanceOf(alice), 0);
        assertEq(stakingToken.balanceOf(address(staking)), 100 ether);
    }

    function test_UsersStakeIndependently() public {
        _stake(alice, 100 ether);
        _stake(bob, 300 ether);
        _stake(alice, 50 ether);

        assertEq(staking.stakedBalance(alice), 150 ether);
        assertEq(staking.stakedBalance(bob), 300 ether);
        assertEq(staking.totalStaked(), 450 ether);
    }

    // ------------------------------------------------------------- Unstaking

    function test_PartialAndFullUnstakeReturnPrincipalToTheStaker() public {
        _stake(alice, 100 ether);
        _stake(bob, 300 ether);

        vm.expectEmit(address(staking));
        emit StakeFlowStaking.Unstaked(alice, 40 ether);
        _unstake(alice, 40 ether);

        assertEq(staking.stakedBalance(alice), 60 ether);
        assertEq(stakingToken.balanceOf(alice), 40 ether);

        _unstake(alice, 60 ether);

        assertEq(staking.stakedBalance(alice), 0);
        assertEq(stakingToken.balanceOf(alice), 100 ether);
        assertEq(staking.stakedBalance(bob), 300 ether);
        assertEq(staking.totalStaked(), 300 ether);
        assertEq(stakingToken.balanceOf(address(staking)), 300 ether);
    }

    // --------------------------------------------------------------- Rewards

    function test_PendingRewardsFollowTheRate() public {
        _fund(10 ether);
        _stake(alice, 100 ether);

        skip(100);

        assertEq(staking.pendingRewards(alice), 100 * RATE);
        assertEq(staking.availableRewards(), 10 ether - 100 * RATE);
    }

    function test_RewardsAreSharedByStakeWeight() public {
        _fund(10 ether);
        _stake(alice, 100 ether);
        _stake(bob, 300 ether);

        skip(100);

        assertEq(staking.pendingRewards(alice), 0.25 ether);
        assertEq(staking.pendingRewards(bob), 0.75 ether);
    }

    function test_LateStakerEarnsOnlyFromTheStakeTime() public {
        _fund(10 ether);
        _stake(alice, 100 ether);
        skip(100);
        _stake(bob, 100 ether);
        skip(100);

        assertEq(staking.pendingRewards(alice), 1.5 ether);
        assertEq(staking.pendingRewards(bob), 0.5 ether);
    }

    function test_ClaimTransfersOnlyTheCallersRewards() public {
        _fund(10 ether);
        _stake(alice, 100 ether);
        _stake(bob, 100 ether);
        skip(100);

        vm.expectEmit(address(staking));
        emit StakeFlowStaking.RewardsClaimed(alice, 0.5 ether);
        _claim(alice);

        assertEq(rewardToken.balanceOf(alice), 0.5 ether);
        assertEq(staking.pendingRewards(alice), 0);
        assertEq(staking.pendingRewards(bob), 0.5 ether);
        assertEq(rewardToken.balanceOf(address(staking)), 9.5 ether);
        assertEq(staking.stakedBalance(alice), 100 ether);
    }

    function test_RewardsStayClaimableAfterAFullUnstake() public {
        _fund(10 ether);
        _stake(alice, 100 ether);
        skip(100);
        _unstake(alice, 100 ether);
        skip(100);

        assertEq(staking.pendingRewards(alice), 1 ether);
        _claim(alice);
        assertEq(rewardToken.balanceOf(alice), 1 ether);
    }

    function test_AccountingHoldsAcrossStakeAndUnstake() public {
        _fund(10 ether);
        _stake(alice, 100 ether);
        skip(100); // alice 1
        _stake(bob, 100 ether);
        skip(100); // alice 0.5, bob 0.5
        _unstake(alice, 100 ether);
        skip(100); // bob 1

        assertEq(staking.pendingRewards(alice), 1.5 ether);
        assertEq(staking.pendingRewards(bob), 1.5 ether);
        assertEq(staking.availableRewards(), 7 ether);
    }

    function test_NoRewardsAccrueWithoutFunding() public {
        _stake(alice, 100 ether);
        skip(1 days);

        assertEq(staking.pendingRewards(alice), 0);
        assertEq(staking.availableRewards(), 0);
    }

    function test_BudgetIsKeptWhileNobodyStakes() public {
        _fund(10 ether);
        skip(1 days);

        assertEq(staking.availableRewards(), 10 ether);
        _stake(alice, 100 ether);
        assertEq(staking.pendingRewards(alice), 0);
        skip(100);
        assertEq(staking.pendingRewards(alice), 1 ether);
    }

    function test_AccrualStopsWhenTheBudgetIsExhausted() public {
        _fund(1 ether);
        _stake(alice, 100 ether);

        skip(500);
        assertEq(staking.pendingRewards(alice), 1 ether);
        assertEq(staking.availableRewards(), 0);

        skip(500);
        assertEq(staking.pendingRewards(alice), 1 ether);
        _claim(alice);
        assertEq(rewardToken.balanceOf(alice), 1 ether);
        assertEq(rewardToken.balanceOf(address(staking)), 0);
    }

    function test_NewFundingDoesNotPayForTimeAlreadyPassed() public {
        _fund(1 ether);
        _stake(alice, 100 ether);
        skip(500);

        _fund(10 ether);
        assertEq(staking.pendingRewards(alice), 1 ether);

        skip(100);
        assertEq(staking.pendingRewards(alice), 2 ether);
    }

    // --------------------------------------------------------------- Funding

    function test_FundingUpdatesTheBudget() public {
        _mintAndApprove(rewardToken, owner, 10 ether);

        vm.expectEmit(address(staking));
        emit StakeFlowStaking.RewardsFunded(owner, 10 ether);
        vm.prank(owner);
        staking.fundRewards(10 ether);
        _fund(5 ether);

        assertEq(staking.availableRewards(), 15 ether);
        assertEq(rewardToken.balanceOf(address(staking)), 15 ether);
    }

    function test_PlainTransferIsNotCountedAsFunding() public {
        _mint(rewardToken, address(staking), 10 ether);
        _stake(alice, 100 ether);
        skip(100);

        assertEq(staking.availableRewards(), 0);
        assertEq(staking.pendingRewards(alice), 0);
    }

    // ------------------------------------------------------------- Ownership

    function test_OwnershipTransferNeedsAcceptance() public {
        vm.expectEmit(address(staking));
        emit Ownable2Step.OwnershipTransferStarted(owner, alice);
        vm.prank(owner);
        staking.transferOwnership(alice);

        assertEq(staking.owner(), owner);
        assertEq(staking.pendingOwner(), alice);

        vm.prank(alice);
        staking.acceptOwnership();

        assertEq(staking.owner(), alice);
        assertEq(staking.pendingOwner(), address(0));

        vm.prank(alice);
        staking.pause();
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, owner));
        vm.prank(owner);
        staking.unpause();
    }

    function test_PendingTransferCanBeCancelled() public {
        vm.startPrank(owner);
        staking.transferOwnership(alice);
        staking.transferOwnership(address(0));
        vm.stopPrank();

        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        vm.prank(alice);
        staking.acceptOwnership();
        assertEq(staking.owner(), owner);
    }

    // ----------------------------------------------------------------- Pause

    function test_PauseBlocksOnlyNewStakes() public {
        _fund(10 ether);
        _stake(alice, 100 ether);
        skip(100);

        vm.expectEmit(address(staking));
        emit Pausable.Paused(owner);
        _pause();
        _mintAndApprove(stakingToken, bob, 1 ether);

        vm.expectRevert(Pausable.EnforcedPause.selector);
        vm.prank(bob);
        staking.stake(1 ether);

        // Rewards keep accruing, and exits, claims and funding stay open.
        skip(100);
        assertEq(staking.pendingRewards(alice), 2 ether);
        _claim(alice);
        _unstake(alice, 100 ether);
        _fund(1 ether);
        assertEq(stakingToken.balanceOf(alice), 100 ether);
        assertEq(rewardToken.balanceOf(alice), 2 ether);
        assertEq(staking.availableRewards(), 9 ether);
    }

    function test_UnpauseRestoresStaking() public {
        _pause();

        vm.expectEmit(address(staking));
        emit Pausable.Unpaused(owner);
        vm.prank(owner);
        staking.unpause();
        _stake(alice, 1 ether);

        assertFalse(staking.paused());
        assertEq(staking.stakedBalance(alice), 1 ether);
    }
}
