"use client";

import type { ReactNode } from "react";
import { DeployDemo } from "./DeployDemo";
import { DnsDemo } from "./DnsDemo";
import { GatewayDemo } from "./GatewayDemo";
import { HttpDemo } from "./HttpDemo";
import { IdempotencyDemo } from "./IdempotencyDemo";
import { LoadBalancerDemo } from "./LoadBalancerDemo";
import { PaginationDemo } from "./PaginationDemo";
import { PollingDemo } from "./PollingDemo";
import { RateAlgoDemo } from "./RateAlgoDemo";
import { RateLimitBasicsDemo } from "./RateLimitBasicsDemo";
import { RedisRateLimitDemo } from "./RedisRateLimitDemo";
import { RestDemo } from "./RestDemo";
import { RetryDemo } from "./RetryDemo";
import { ReverseProxyDemo } from "./ReverseProxyDemo";
import { SseDemo } from "./SseDemo";
import { TcpUdpDemo } from "./TcpUdpDemo";
import { TimeoutDemo } from "./TimeoutDemo";
import { WebSocketDemo } from "./WebSocketDemo";

export const week2Demos: Record<string, () => ReactNode> = {
  // Week 2 Day 1
  "dns-resolution": () => <DnsDemo />,
  "http-https": () => <HttpDemo />,
  "tcp-udp": () => <TcpUdpDemo />,
  // Week 2 Day 2
  "rest-api": () => <RestDemo />,
  polling: () => <PollingDemo />,
  sse: () => <SseDemo />,
  websockets: () => <WebSocketDemo />,
  // Week 2 Day 3
  "reverse-proxy": () => <ReverseProxyDemo />,
  "load-balancing": () => <LoadBalancerDemo />,
  "api-gateway": () => <GatewayDemo />,
  "deploy-routing": () => <DeployDemo />,
  // Week 2 Day 4
  "rate-limit-basics": () => <RateLimitBasicsDemo />,
  "rate-limit-algorithms": () => <RateAlgoDemo />,
  "distributed-rate-limit": () => <RedisRateLimitDemo />,
  // Week 2 Day 5
  pagination: () => <PaginationDemo />,
  idempotency: () => <IdempotencyDemo />,
  "retries-backoff": () => <RetryDemo />,
  timeouts: () => <TimeoutDemo />,
};

export default function Week2Demo({ sectionId }: { sectionId: string }) {
  const render = week2Demos[sectionId];
  return render ? <div>{render()}</div> : null;
}
