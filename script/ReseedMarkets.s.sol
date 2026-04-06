// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Prices as of March 27, 2025: BTC ~$87k, ETH ~$2,050, SOL ~$86

import "forge-std/Script.sol";
import "../src/PredictMeAMM.sol";

contract ReseedMarkets is Script {
    address constant CONTRACT = 0x6ce733DE3D531fa12309F3103A415D43a279623A;

    function run() external {
        uint256 key = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(key);

        PredictMeAMM amm = PredictMeAMM(payable(CONTRACT));
        uint256 now_ = block.timestamp;

        // 1. BTC $100k
        string[] memory m1 = new string[](2);
        m1[0] = "Yes"; m1[1] = "No";
        amm.createMarket{value: 0.003 ether}(
            "Will BTC close above $100,000 by end of Q2 2025?",
            "BTC is currently ~$87k. ATH was $109k in Jan 2025. Can it reclaim 6 figures before July?",
            m1, now_ + 89 days, "gold"
        );

        // 2. ETH $2500
        string[] memory m2 = new string[](2);
        m2[0] = "Yes"; m2[1] = "No";
        amm.createMarket{value: 0.003 ether}(
            "Will ETH recover above $2,500 before July 2025?",
            "ETH is sitting at ~$2,050 after a rough Q1. Can it bounce back to $2,500 before July?",
            m2, now_ + 85 days, "fire"
        );

        // 3. SOL $150
        string[] memory m3 = new string[](2);
        m3[0] = "Yes"; m3[1] = "No";
        amm.createMarket{value: 0.003 ether}(
            "Will SOL reach $150 before August 2025?",
            "SOL is at ~$86 right now, down from ATH of $295. $150 would be a ~75% gain from here.",
            m3, now_ + 89 days, "nova"
        );

        // 4. BTC dump
        string[] memory m4 = new string[](2);
        m4[0] = "Yes"; m4[1] = "No";
        amm.createMarket{value: 0.003 ether}(
            "Will BTC drop below $60,000 at any point in 2025?",
            "BTC at $87k now. Bears think a retest of $60k is coming. Will it happen before EOY?",
            m4, now_ + 89 days, "crimson"
        );

        // 5. Indonesia WC
        string[] memory m5 = new string[](2);
        m5[0] = "Yes"; m5[1] = "No";
        amm.createMarket{value: 0.003 ether}(
            "Will Indonesia qualify for the 2026 FIFA World Cup?",
            "Indonesia is on a historic qualifying run in the AFC third round. Can Garuda make it?",
            m5, now_ + 30 days, "bloom"
        );

        // 6. Fed cut
        string[] memory m6 = new string[](2);
        m6[0] = "Yes, at least 1 cut"; m6[1] = "No cuts";
        amm.createMarket{value: 0.003 ether}(
            "Will the US Fed cut interest rates in Q3 2025?",
            "The Fed holds at 4.25-4.5%. Markets pricing 2 cuts for 2025. Will one happen in Q3?",
            m6, now_ + 89 days, "shadow"
        );

        // 7. Best performer
        string[] memory m7 = new string[](3);
        m7[0] = "BTC"; m7[1] = "ETH"; m7[2] = "SOL";
        amm.createMarket{value: 0.004 ether}(
            "Best performer in 2025: BTC, ETH, or SOL?",
            "BTC at $87k, ETH at $2,050, SOL at $86. Which has the highest % gain by end of 2025?",
            m7, now_ + 89 days, "ocean"
        );

        vm.stopBroadcast();
        console.log("7 realistic markets seeded!");
    }
}
