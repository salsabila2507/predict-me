// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/PredictMeAMM.sol";

contract SeedMarkets is Script {
    address constant CONTRACT = 0x6ce733DE3D531fa12309F3103A415D43a279623A;

    function run() external {
        uint256 key = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(key);

        PredictMeAMM amm = PredictMeAMM(payable(CONTRACT));
        uint256 now_ = block.timestamp;

        // 1. Crypto — ETH
        string[] memory eth = new string[](2);
        eth[0] = "Yes, easily"; eth[1] = "Not this year";
        amm.createMarket{value: 0.003 ether}(
            "Will ETH reach $10,000 before end of 2025?",
            "Ethereum has been consolidating. Can it break ATH and hit 5 figures?",
            eth, now_ + 60 days, "fire"
        );

        // 2. Crypto — BTC
        string[] memory btc = new string[](2);
        btc[0] = "To the moon"; btc[1] = "No chance";
        amm.createMarket{value: 0.003 ether}(
            "Will Bitcoin hit $200k in 2025?",
            "Post-halving bull run in full effect. Will BTC break $200k this cycle?",
            btc, now_ + 90 days, "gold"
        );

        // 3. Sports — World Cup
        string[] memory wc = new string[](3);
        wc[0] = "Brazil"; wc[1] = "Argentina"; wc[2] = "Other";
        amm.createMarket{value: 0.004 ether}(
            "Who wins the 2026 FIFA World Cup?",
            "The biggest football event of 2026. Which nation takes the trophy?",
            wc, now_ + 89 days, "ocean"
        );

        // 4. Sports — Indonesia
        string[] memory ina = new string[](2);
        ina[0] = "Garuda flies!"; ina[1] = "Not this time";
        amm.createMarket{value: 0.003 ether}(
            "Will Indonesia qualify for the 2026 FIFA World Cup?",
            "Indonesia is on a historic run. Can Garuda make it to the biggest stage?",
            ina, now_ + 30 days, "bloom"
        );

        // 5. Politics
        string[] memory us = new string[](2);
        us[0] = "Republican"; us[1] = "Democrat";
        amm.createMarket{value: 0.003 ether}(
            "Who wins the 2028 US Presidential Election?",
            "The race for the White House. Which party takes the presidency in 2028?",
            us, now_ + 89 days, "shadow"
        );

        // 6. Crypto — Base
        string[] memory base_ = new string[](2);
        base_[0] = "Yes, Based"; base_[1] = "Not yet";
        amm.createMarket{value: 0.003 ether}(
            "Will Base become top 3 L2 by TVL before 2026?",
            "Base is growing fast. Can it overtake Arbitrum or OP Mainnet by TVL?",
            base_, now_ + 89 days, "nova"
        );

        // 7. Crypto — multi outcome
        string[] memory dom = new string[](3);
        dom[0] = "Bitcoin"; dom[1] = "Ethereum"; dom[2] = "Other";
        amm.createMarket{value: 0.004 ether}(
            "Which crypto will have the best ROI in 2025?",
            "BTC, ETH, or a dark horse? Pick the best performing asset of 2025.",
            dom, now_ + 89 days, "crimson"
        );

        vm.stopBroadcast();
        console.log("7 markets created!");
    }
}
