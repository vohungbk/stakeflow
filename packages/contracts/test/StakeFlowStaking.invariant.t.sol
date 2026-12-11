// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {StakingHandler} from "./helpers/StakingHandler.sol";
import {StakingTest} from "./helpers/StakingTest.sol";

contract StakeFlowStakingInvariantTest is StakingTest {
    StakingHandler private handler;

    function setUp() public override {
        super.setUp();
        handler = new StakingHandler(staking, owner);
        targetContract(address(handler));
    }

    // ------------------------------------------------------ Principal safety

    function invariant_PrincipalIsFullyBacked() public view {
        assertEq(stakingToken.balanceOf(address(staking)), staking.totalStaked());
        assertFalse(handler.excessUnstakeSucceeded());
    }

    function invariant_UsersGetBackOnlyTheirOwnPrincipal() public view {
        for (uint256 i = 0; i < 3; i++) {
            address user = handler.users(i);
            assertLe(handler.withdrawn(user), handler.deposited(user));
            assertEq(stakingToken.balanceOf(user), handler.withdrawn(user));
        }
    }

    // ------------------------------------------------------- Reward solvency

    function invariant_RewardsNeverExceedTheFunding() public view {
        uint256 owed = handler.totalPending() + staking.availableRewards();
        assertLe(handler.claimed() + owed, handler.funded());
        assertEq(rewardToken.balanceOf(address(staking)), handler.funded() - handler.claimed());
        assertGe(rewardToken.balanceOf(address(staking)), owed);
    }

    function invariant_RewardsNeverExceedTheRate() public view {
        assertLe(handler.claimed() + handler.totalPending(), RATE * handler.stakedSeconds());
        assertFalse(handler.accruedAfterExhaustion());
    }

    // ------------------------------------------------ Accounting consistency

    function invariant_TotalStakedMatchesThePositions() public view {
        uint256 sum;
        for (uint256 i = 0; i < 3; i++) {
            address user = handler.users(i);
            uint256 position = staking.stakedBalance(user);
            assertEq(position, handler.deposited(user) - handler.withdrawn(user));
            sum += position;
        }
        assertEq(staking.totalStaked(), sum);
        assertFalse(handler.pausedStakeSucceeded());
    }

    /// @dev Everybody leaves and claims. The state is restored afterwards.
    function invariant_EveryoneCanExitAndClaim() public {
        uint256 snapshot = vm.snapshotState();

        for (uint256 i = 0; i < 3; i++) {
            address user = handler.users(i);
            uint256 position = staking.stakedBalance(user);
            if (position > 0) _unstake(user, position);
            if (staking.pendingRewards(user) > 0) _claim(user);
        }
        assertEq(staking.totalStaked(), 0);
        assertEq(stakingToken.balanceOf(address(staking)), 0);

        assertTrue(vm.revertToState(snapshot));
    }
}
