import { Tooltip, Typography } from "antd";
import { CircleHelp } from "lucide-react";
import type { MetricValue as Metric } from "@tiktokcontrol/contracts";
import { formatNumber } from "../format";

export default function MetricValue({ metric }: { metric: Metric }) {
  if (metric.status !== "available") {
    return (
      <Tooltip title={metric.reason ?? "该指标尚未获得接口支持"}>
        <span className="metric-unavailable">暂不可用 <CircleHelp size={13} /></span>
      </Tooltip>
    );
  }
  return <Typography.Text strong>{formatNumber(metric.value)}</Typography.Text>;
}
