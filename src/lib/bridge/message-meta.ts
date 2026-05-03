/**
 * Bridge Message Meta — metadata for remote bridge messages.
 *
 * Uses HTML comment format (like <!--files:...-->) to store metadata
 * in message content without changing database schema.
 */

import type { ChannelType } from './types';

export type BridgeMessageStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface BridgeMessageMeta {
  channelType: ChannelType;
  chatId: string;
  messageId: string;
  status: BridgeMessageStatus;
  timestamp: number;
  error?: string;
  retryCount?: number;
  originalText?: string;
}

const META_PREFIX = '<!--bridge_meta:';
const META_SUFFIX = '-->';

export function encodeBridgeMeta(meta: BridgeMessageMeta): string {
  return `${META_PREFIX}${JSON.stringify(meta)}${META_SUFFIX}`;
}

export function decodeBridgeMeta(content: string): BridgeMessageMeta | null {
  const startIdx = content.indexOf(META_PREFIX);
  if (startIdx === -1) return null;

  const endIdx = content.indexOf(META_SUFFIX, startIdx);
  if (endIdx === -1) return null;

  const jsonStr = content.slice(startIdx + META_PREFIX.length, endIdx);
  try {
    return JSON.parse(jsonStr) as BridgeMessageMeta;
  } catch {
    return null;
  }
}

export function stripBridgeMeta(content: string): string {
  const startIdx = content.indexOf(META_PREFIX);
  if (startIdx === -1) return content;

  const endIdx = content.indexOf(META_SUFFIX, startIdx);
  if (endIdx === -1) return content;

  return content.slice(0, startIdx) + content.slice(endIdx + META_SUFFIX.length);
}

export function hasBridgeMeta(content: string): boolean {
  return content.includes(META_PREFIX);
}

export function injectBridgeMeta(content: string, meta: BridgeMessageMeta): string {
  if (hasBridgeMeta(content)) {
    const startIdx = content.indexOf(META_PREFIX);
    const endIdx = content.indexOf(META_SUFFIX, startIdx);
    if (endIdx !== -1) {
      const before = content.slice(0, startIdx);
      const after = content.slice(endIdx + META_SUFFIX.length);
      return before + encodeBridgeMeta(meta) + after;
    }
  }
  return encodeBridgeMeta(meta) + content;
}

export function updateBridgeMetaStatus(
  content: string,
  status: BridgeMessageStatus,
  error?: string
): string {
  const meta = decodeBridgeMeta(content);
  if (!meta) return content;

  const updatedMeta: BridgeMessageMeta = {
    ...meta,
    status,
    ...(error !== undefined ? { error } : {}),
  };

  return injectBridgeMeta(stripBridgeMeta(content), updatedMeta);
}

export type ChannelIconInfo = {
  name: string;
  icon: string;
  color: string;
};

const CHANNEL_ICONS: Record<string, ChannelIconInfo> = {
  telegram: { name: 'Telegram', icon: '✈️', color: 'bg-blue-500' },
  discord: { name: 'Discord', icon: '💬', color: 'bg-indigo-500' },
  feishu: { name: '飞书', icon: '📋', color: 'bg-cyan-500' },
  qq: { name: 'QQ', icon: '🐧', color: 'bg-sky-500' },
  weixin: { name: '微信', icon: '💚', color: 'bg-green-500' },
};

export function getChannelIcon(channelType: string): ChannelIconInfo {
  return CHANNEL_ICONS[channelType.toLowerCase()] || {
    name: channelType,
    icon: '🔗',
    color: 'bg-gray-500',
  };
}

export function getStatusLabel(status: BridgeMessageStatus): string {
  switch (status) {
    case 'queued': return '排队中';
    case 'running': return '处理中';
    case 'completed': return '已完成';
    case 'failed': return '失败';
    default: return status;
  }
}

export function getStatusColorClass(status: BridgeMessageStatus): string {
  switch (status) {
    case 'queued': return 'text-muted-foreground';
    case 'running': return 'text-status-warning-foreground';
    case 'completed': return 'text-status-success-foreground';
    case 'failed': return 'text-status-error-foreground';
    default: return 'text-muted-foreground';
  }
}
