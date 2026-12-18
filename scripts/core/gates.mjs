export const PUBLISH_CONFIRMATION = "PUBLISH";

export const evaluatePublishGate = ({
  mode = "draft",
  confirm = null,
  env = process.env,
  envName,
}) => {
  if (mode === "draft") {
    return {allowed: true, draftOnly: true, blockers: []};
  }
  if (!envName) throw new Error("缺少发布环境变量名");
  const blockers = [];
  if (env[envName] !== "1") {
    blockers.push({
      code: "env_gate_closed",
      message: `发布开关未开启：设置 ${envName}=1 后重新启动进程。`,
    });
  }
  if (confirm !== PUBLISH_CONFIRMATION) {
    blockers.push({
      code: "confirm_required",
      message: `真实发布需要 confirm 参数精确等于 "${PUBLISH_CONFIRMATION}"。`,
    });
  }
  return {
    allowed: blockers.length === 0,
    draftOnly: false,
    blockers,
  };
};
