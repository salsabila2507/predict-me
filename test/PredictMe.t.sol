// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/PredictMe.sol";

contract MockPriceFeed {
    int256 public price;
    constructor(int256 _price) { price = _price; }
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (1, price, block.timestamp, block.timestamp, 1);
    }
}

contract PredictMeTest is Test {
    PredictMe public pm;
    address admin = address(0x1);
    address alice = address(0x2);
    address bob   = address(0x3);

    function setUp() public {
        pm = new PredictMe(admin);
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
    }

    function _createPoliticsMarket() internal returns (uint256) {
        vm.prank(alice);
        return pm.createMarket(
            "Will candidate X win?",
            "Yes", "No",
            PredictMe.Category.POLITICS,
            block.timestamp + 2 hours,
            block.timestamp + 3 hours,
            address(0), 0, false
        );
    }

    function testCreateMarket() public {
        uint256 id = _createPoliticsMarket();
        assertEq(id, 1);
        PredictMe.Market memory m = pm.getMarket(1);
        assertEq(m.question, "Will candidate X win?");
    }

    function testPlaceBet() public {
        _createPoliticsMarket();
        vm.prank(alice);
        pm.placeBet{value: 0.1 ether}(1, 1);
        vm.prank(bob);
        pm.placeBet{value: 0.2 ether}(1, 2);

        PredictMe.Market memory m = pm.getMarket(1);
        assertEq(m.poolA, 0.1 ether);
        assertEq(m.poolB, 0.2 ether);
    }

    function testResolveAndClaim() public {
        _createPoliticsMarket();
        vm.prank(alice);
        pm.placeBet{value: 0.1 ether}(1, 1);
        vm.prank(bob);
        pm.placeBet{value: 0.2 ether}(1, 2);

        // admin resolves: option 1 wins
        vm.prank(admin);
        pm.resolveAdmin(1, 1);

        uint256 balBefore = alice.balance;
        vm.prank(alice);
        pm.claim(1);
        uint256 balAfter = alice.balance;

        // alice bet 0.1 on winning side, total pool 0.3
        // gross = 0.1 * 0.3 / 0.1 = 0.3, fee 2% = 0.006, payout = 0.294
        assertApproxEqAbs(balAfter - balBefore, 0.294 ether, 0.001 ether);
    }

    function testCryptoResolve() public {
        MockPriceFeed feed = new MockPriceFeed(3000e8); // $3000

        vm.prank(alice);
        uint256 id = pm.createMarket(
            "Will ETH be above $2500?",
            "Yes", "No",
            PredictMe.Category.CRYPTO,
            block.timestamp + 2 hours,
            block.timestamp + 3 hours,
            address(feed),
            2500e8,
            true // resolveAbove
        );

        vm.prank(alice);
        pm.placeBet{value: 0.1 ether}(id, 1);
        vm.prank(bob);
        pm.placeBet{value: 0.1 ether}(id, 2);

        vm.warp(block.timestamp + 4 hours);
        pm.resolveCrypto(id);

        PredictMe.Market memory m = pm.getMarket(id);
        assertEq(m.outcome, 1); // Yes wins, price 3000 >= 2500
    }
}
