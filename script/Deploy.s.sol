// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/PredictMe.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address admin = vm.envAddress("ADMIN_ADDRESS");

        vm.startBroadcast(deployerPrivateKey);
        PredictMe predictMe = new PredictMe(admin);
        vm.stopBroadcast();

        console.log("PredictMe deployed at:", address(predictMe));
        console.log("Admin:", admin);
    }
}
