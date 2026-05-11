import { MonitorPage } from "@/features/monitor/components/monitor-page"

export default function MonitorRoute() {
  return (
    <>
      <link rel="preload" href="/textures/earth-topology.png" as="image" />
      <MonitorPage />
    </>
  )
}
