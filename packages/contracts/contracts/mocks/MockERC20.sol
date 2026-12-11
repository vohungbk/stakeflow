// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MockERC20
/// @notice Test token with a public, capped mint that works as a faucet.
/// @dev Development and Sepolia only. The token has no value.
contract MockERC20 is ERC20 {
    /// @notice Largest amount that one mint call can create.
    uint256 public constant MAX_MINT_PER_CALL = 1_000 ether;

    error MintAmountTooHigh(uint256 amount, uint256 maximum);

    constructor(string memory name_, string memory symbol_) ERC20(name_, symbol_) {}

    function mint(address to, uint256 amount) external {
        if (amount > MAX_MINT_PER_CALL) revert MintAmountTooHigh(amount, MAX_MINT_PER_CALL);
        _mint(to, amount);
    }
}
