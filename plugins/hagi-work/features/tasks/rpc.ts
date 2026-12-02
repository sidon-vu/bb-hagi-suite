// Hợp đồng RPC của bảng Việc, chỉ server dùng (giao diện chỉ import kiểu từ đây, không kéo SDK backend vào bundle).
import { defineRpcContract } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { result, status, stateInput, stateSchema } from "./contract";

export const rpcContract = defineRpcContract({
  tasks_state: { input: stateInput, output: stateSchema },
  tasks_sync: { input: z.null(), output: result },
  tasks_set_status: { input: z.object({ taskId: z.string(), status }), output: result },
  tasks_github: {
    input: z.object({ taskId: z.string(), action: z.enum(["close", "reopen"]) }),
    output: result,
  },
});
