import { Tag } from "antd";
import type { CapabilityState, ConnectionState, InteractionStatus } from "@tiktokcontrol/contracts";

const labels: Record<string, { label: string; color: string }> = {
  available: { label: "已开通", color: "green" },
  pending: { label: "申请中", color: "gold" },
  denied: { label: "已拒绝", color: "red" },
  expired: { label: "已过期", color: "red" },
  unsupported: { label: "暂不支持", color: "default" },
  active: { label: "正常", color: "green" },
  expiring: { label: "即将过期", color: "gold" },
  disabled: { label: "已停用", color: "default" },
  replied: { label: "已回复", color: "green" },
  retrying: { label: "重试中", color: "blue" },
  failed: { label: "失败", color: "red" },
  ignored: { label: "已忽略", color: "default" },
};

export default function StatusTag({ status }: { status: CapabilityState | ConnectionState | InteractionStatus | string }) {
  const item = labels[status] ?? { label: status, color: "default" };
  return <Tag color={item.color}>{item.label}</Tag>;
}
