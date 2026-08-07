import type { ReactNode } from "react";
import { Space, Typography } from "antd";

export default function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <Typography.Title level={2}>{title}</Typography.Title>
        <Typography.Paragraph type="secondary">{description}</Typography.Paragraph>
      </div>
      {actions && <Space wrap>{actions}</Space>}
    </div>
  );
}
