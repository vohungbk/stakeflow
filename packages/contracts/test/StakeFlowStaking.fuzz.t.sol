// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {StakeFlowStaking} from "../contracts/StakeFlowStaking.sol";
import {StakingTest} from "./helpers/StakingTest.sol";

/// @dev Amounts are bounded so the capped faucet needs a limited number of calls.
contract StakeFlowStakingFuzzTest is StakingTest {
    uint256 private constant MAX_AMOUNT = 50_000 ether;

    /// @dev Largest rounding loss of one settlement: totalStaked / 1e18, plus one.
    function _dust(uint256 totalStaked) private pure returns (uint256) {
        return totalStaked / 1e18 + 1;
    }

    function testFuzz_StakeAndUnstakeKeepThePrincipal(uint256 staked, uint256 unstaked) public {
        staked = bound(staked, 1, MAX_AMOUNT);
        unstaked = bound(unstaked, 1, staked);

        _stake(alice, staked);
        _unstake(alice, unstaked);

        assertEq(staking.stakedBalance(alice), staked - unstaked);
        assertEq(staking.totalStaked(), staked - unstaked);
        assertEq(stakingToken.balanceOf(alice), unstaked);
        assertEq(stakingToken.balanceOf(address(staking)), staked - unstaked);
    }

    function testFuzz_UnstakeAboveThePositionReverts(uint256 staked, uint256 requested) public {
        staked = bound(staked, 1, MAX_AMOUNT);
        requested = bound(requested, staked + 1, type(uint256).max);
        _stake(alice, staked);

        vm.expectRevert(
            abi.encodeWithSelector(
                StakeFlowStaking.InsufficientStake.selector,
                requested,
                staked
            )
        );
        vm.prank(alice);
        staking.unstake(requested);
    }

    function testFuzz_SingleStakerEarnsTheReleasedAmount(
        uint256 rate,
        uint256 amount,
        uint256 funding,
        uint256 elapsed
    ) public {
        rate = bound(rate, 1, 1 ether);
        amount = bound(amount, 1, MAX_AMOUNT);
        funding = bound(funding, 1, MAX_AMOUNT);
        elapsed = bound(elapsed, 0, 365 days);
        staking = new StakeFlowStaking(stakingToken, rewardToken, rate, owner);
        _fund(funding);
        _stake(alice, amount);

        skip(elapsed);

        uint256 released = Math.min(rate * elapsed, funding);
        uint256 pending = staking.pendingRewards(alice);
        assertLe(pending, released);
        assertGe(pending + _dust(amount), released);
        assertEq(staking.availableRewards(), funding - released);
    }

    function testFuzz_TwoStakersShareByWeight(
        uint256 amountA,
        uint256 amountB,
        uint256 elapsed
    ) public {
        amountA = bound(amountA, 1 ether, MAX_AMOUNT);
        amountB = bound(amountB, 1 ether, MAX_AMOUNT);
        elapsed = bound(elapsed, 1, 1 days);
        _fund(1_000 ether);
        _stake(alice, amountA);
        _stake(bob, amountB);

        skip(elapsed);

        uint256 total = amountA + amountB;
        uint256 released = elapsed * RATE;
        assertApproxEqAbs(
            staking.pendingRewards(alice),
            Math.mulDiv(released, amountA, total),
            _dust(total)
        );
        assertApproxEqAbs(
            staking.pendingRewards(bob),
            Math.mulDiv(released, amountB, total),
            _dust(total)
        );
        assertLe(staking.pendingRewards(alice) + staking.pendingRewards(bob), released);
    }

    function testFuzz_FundingAddsToTheRemainingBudget(
        uint256 first,
        uint256 second,
        uint256 elapsed
    ) public {
        first = bound(first, 1, MAX_AMOUNT);
        second = bound(second, 1, MAX_AMOUNT);
        elapsed = bound(elapsed, 0, 365 days);
        _fund(first);
        _stake(alice, 100 ether);
        skip(elapsed);
        uint256 released = Math.min(elapsed * RATE, first);

        _fund(second);

        assertEq(staking.availableRewards(), first - released + second);
        assertLe(staking.pendingRewards(alice), released);
        assertGe(staking.pendingRewards(alice) + _dust(100 ether), released);
    }

    /// @dev Random stake, unstake and claim steps of two users, then both leave.
    function testFuzz_SequenceKeepsEveryUserSolvent(uint256[12] calldata seeds) public {
        address[2] memory users = [alice, bob];
        uint256 funded = 100 ether;
        uint256 claimed;
        _fund(funded);

        for (uint256 i = 0; i < seeds.length; i++) {
            uint256 seed = seeds[i];
            address user = users[seed % 2];
            uint256 action = (seed >> 8) % 3;
            skip((seed >> 16) % 1 days);

            if (action == 0) {
                _stake(user, ((seed >> 64) % 1_000 ether) + 1);
            } else if (action == 1 && staking.stakedBalance(user) > 0) {
                _unstake(user, ((seed >> 64) % staking.stakedBalance(user)) + 1);
            } else if (staking.pendingRewards(user) > 0) {
                claimed += staking.pendingRewards(user);
                _claim(user);
            }
            assertEq(
                staking.totalStaked(),
                staking.stakedBalance(alice) + staking.stakedBalance(bob)
            );
        }

        for (uint256 i = 0; i < users.length; i++) {
            if (staking.stakedBalance(users[i]) > 0) {
                _unstake(users[i], staking.stakedBalance(users[i]));
            }
            if (staking.pendingRewards(users[i]) > 0) {
                claimed += staking.pendingRewards(users[i]);
                _claim(users[i]);
            }
        }

        assertEq(staking.totalStaked(), 0);
        assertEq(stakingToken.balanceOf(address(staking)), 0);
        assertLe(claimed + staking.availableRewards(), funded);
        assertEq(rewardToken.balanceOf(address(staking)), funded - claimed);
    }
}
