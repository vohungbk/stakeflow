// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {Test} from "forge-std/Test.sol";
import {MockERC20} from "../contracts/mocks/MockERC20.sol";

contract MockERC20Test is Test {
    MockERC20 private token = new MockERC20("Test", "TST");

    function test_MintCreditsTheRecipientUpToTheCap() public {
        token.mint(address(this), token.MAX_MINT_PER_CALL());

        assertEq(token.balanceOf(address(this)), 1_000 ether);
        assertEq(token.totalSupply(), 1_000 ether);
        assertEq(token.decimals(), 18);
    }

    function test_RevertWhen_MintIsAboveTheCap() public {
        vm.expectRevert(
            abi.encodeWithSelector(MockERC20.MintAmountTooHigh.selector, 1_000 ether + 1, 1_000 ether)
        );
        token.mint(address(this), 1_000 ether + 1);
    }
}
