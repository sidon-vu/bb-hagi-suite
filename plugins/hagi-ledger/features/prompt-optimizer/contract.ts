import { defineRpcContract } from "@get-bb/plugin-sdk";
import { promptOptimizerMethods } from "./schema";

export const rpcContract = defineRpcContract(promptOptimizerMethods);
