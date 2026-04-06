// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/PredictMeAMM.sol";

contract PredictMeAMMTest is Test {
    PredictMeAMM public amm;
    address admin    = address(0x1);
    address alice    = address(0x2);
    address bob      = address(0x3);
    address carol    = address(0x4);

    string[] twoOutcomes;
    string[] threeOutcomes;

    function setUp() public {
        amm = new PredictMeAMM(admin);
        vm.deal(alice, 100 ether);
        vm.deal(bob,   100 ether);
        vm.deal(carol, 100 ether);

        twoOutcomes.push("Yes");
        twoOutcomes.push("No");

        threeOutcomes.push("Team A");
        threeOutcomes.push("Team B");
        threeOutcomes.push("Draw");
    }

    function _createMarket(address creator, uint256 liquidity) internal returns (uint256) {
        vm.prank(creator);
        return amm.createMarket{value: liquidity}(
            "Will ETH reach $10k?",
            "ETH price prediction",
            twoOutcomes,
            block.timestamp + 3 days,
            "naruto"
        );
    }

    function testCreateMarket() public {
        uint256 id = _createMarket(alice, 0.01 ether);
        assertEq(id, 1);
        (string memory title,,,,,,,,,) = amm.getMarketDetails(1);
        assertEq(title, "Will ETH reach $10k?");
        // reserves split equally: 0.005 each
        assertEq(amm.reserves(1, 0), 0.005 ether);
        assertEq(amm.reserves(1, 1), 0.005 ether);
    }

    function testRejectLowLiquidity() public {
        vm.prank(alice);
        vm.expectRevert("Min 0.001 ETH liquidity");
        amm.createMarket{value: 0.0001 ether}(
            "Test", "desc", twoOutcomes, block.timestamp + 3 days, "goku"
        );
    }

    function testBuyShares() public {
        _createMarket(alice, 0.01 ether);

        vm.prank(bob);
        amm.buyShares{value: 0.001 ether}(1, 0, 0); // buy Yes

        // reserve[0] should increase
        assertGt(amm.reserves(1, 0), 0.005 ether);
        // price of Yes should be > 50%
        assertGt(amm.getCurrentPrice(1, 0), 50);
    }

    function testSellShares() public {
        _createMarket(alice, 0.02 ether);

        vm.prank(bob);
        amm.buyShares{value: 0.001 ether}(1, 0, 0);

        PredictMeAMM.Position[] memory pos = amm.getUserPositions(bob, 1);
        uint256 shares = pos[0].shares;

        uint256 before = bob.balance;
        vm.prank(bob);
        amm.sellShares(1, 0, shares, 0);

        assertGt(bob.balance, before); // got ETH back
    }

    function testResolveAndClaim() public {
        _createMarket(alice, 0.02 ether);

        vm.prank(bob);
        amm.buyShares{value: 0.005 ether}(1, 0, 0); // Yes

        vm.prank(carol);
        amm.buyShares{value: 0.005 ether}(1, 1, 0); // No

        // warp past deadline
        vm.warp(block.timestamp + 4 days);

        // alice resolves: Yes wins
        vm.prank(alice);
        amm.resolveMarket(1, 0);

        uint256 before = bob.balance;
        vm.prank(bob);
        amm.claimWinnings(1);
        assertGt(bob.balance, before);
    }

    function testCreatorFee() public {
        _createMarket(alice, 0.02 ether);

        vm.prank(bob);
        amm.buyShares{value: 0.005 ether}(1, 0, 0);

        vm.warp(block.timestamp + 4 days);
        vm.prank(alice);
        amm.resolveMarket(1, 0);

        uint256 before = alice.balance;
        vm.prank(alice);
        amm.claimCreatorFee(1);
        assertGt(alice.balance, before);
    }

    function testCannotClaimTwice() public {
        _createMarket(alice, 0.02 ether);
        vm.prank(bob);
        amm.buyShares{value: 0.005 ether}(1, 0, 0);
        vm.warp(block.timestamp + 4 days);
        vm.prank(alice);
        amm.resolveMarket(1, 0);
        vm.prank(bob);
        amm.claimWinnings(1);
        vm.prank(bob);
        vm.expectRevert("No winning shares");
        amm.claimWinnings(1);
    }

    function testThreeOutcomeMarket() public {
        vm.prank(alice);
        uint256 id = amm.createMarket{value: 0.03 ether}(
            "World Cup Final",
            "Who wins?",
            threeOutcomes,
            block.timestamp + 30 days,
            "luffy"
        );
        // 3 reserves each = 0.01 ETH
        assertEq(amm.reserves(id, 0), 0.01 ether);
        assertEq(amm.reserves(id, 1), 0.01 ether);
        assertEq(amm.reserves(id, 2), 0.01 ether);
        // all prices = 33%
        assertApproxEqAbs(amm.getCurrentPrice(id, 0), 33, 1);
    }
}
