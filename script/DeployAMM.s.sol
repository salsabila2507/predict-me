// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/PredictMeAMM.sol";

contract DeployAMM is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address feeCollector = vm.envAddress("ADMIN_ADDRESS");

        vm.startBroadcast(deployerKey);
        PredictMeAMM amm = new PredictMeAMM(feeCollector);
        vm.stopBroadcast();

        console.log("PredictMeAMM deployed at:", address(amm));
        console.log("Fee collector:", feeCollector);
    }
}
