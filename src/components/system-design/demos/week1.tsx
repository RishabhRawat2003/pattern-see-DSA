"use client";

import type { ReactNode } from "react";
import { AcidDemo } from "./AcidDemo";
import { AvailabilityDemo } from "./AvailabilityDemo";
import { BaseDemo } from "./BaseDemo";
import { BottleneckDemo } from "./BottleneckDemo";
import { CacheCapacityDemo } from "./CacheCapacityDemo";
import { CapDemo } from "./CapDemo";
import { CascadingFailureDemo } from "./CascadingFailureDemo";
import { ConsistencyDemo } from "./ConsistencyDemo";
import { FailoverDemo } from "./FailoverDemo";
import { IsolationDemo } from "./IsolationDemo";
import { LatencyThroughputDemo } from "./LatencyThroughputDemo";
import { ScalingDemo } from "./ScalingDemo";
import { StatelessDemo } from "./StatelessDemo";
import { StorageBandwidthDemo } from "./StorageBandwidthDemo";
import { TrafficEstimateDemo } from "./TrafficEstimateDemo";

export const week1Demos: Record<string, () => ReactNode> = {

  // Week 1 Day 1
  "latency-throughput": () => <LatencyThroughputDemo />,
  "vertical-horizontal": () => <ScalingDemo />,
  bottlenecks: () => <BottleneckDemo />,
  // Week 1 Day 2
  "availability-reliability": () => <AvailabilityDemo />,
  "fault-tolerance-redundancy": () => <FailoverDemo />,
  "failure-modes": () => <CascadingFailureDemo />,
  // Week 1 Day 3
  "stateless-stateful": () => <StatelessDemo />,
  "cap-theorem": () => <CapDemo />,
  "consistency-models": () => <ConsistencyDemo />,
  // Week 1 Day 4
  "acid-transactions": () => <AcidDemo />,
  "isolation-anomalies": () => <IsolationDemo />,
  "base-eventual": () => <BaseDemo />,
  // Week 1 Day 5
  "traffic-estimation": () => <TrafficEstimateDemo />,
  "storage-bandwidth": () => <StorageBandwidthDemo />,
  "cache-capacity": () => <CacheCapacityDemo />,
};

export default function Week1Demo({ sectionId }: { sectionId: string }) {
  const render = week1Demos[sectionId];
  return render ? <div>{render()}</div> : null;
}
