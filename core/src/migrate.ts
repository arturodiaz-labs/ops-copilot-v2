type V1 = Record<string, any>;

export function migrateOrg(v1: V1, org: string): V1 {
  return {
    schema_version: 1,
    org,
    timezone: undefined,
    language: "es",
    modules: {
      telemetry: {
        name: "dynatrace",
        config: {
          environment: v1.dt_environment,
          context: v1.dt_context,
          service_pattern: v1.dt_service_pattern,
          owner_tag_prefix: v1.dt_owner_tag_prefix,
          error_filter: v1.log_error_filter,
          warn_filter: v1.log_warn_filter,
          client_ip_field: "request_attribute.Client IP",
          user_agent_field: "http.request.header.user-agent",
        },
      },
      code: { name: "azure-devops", config: { organization: v1.ado_org, tenant: v1.ado_tenant } },
    },
    runtime: { cluster: v1.k8s_cluster, namespace: v1.k8s_namespace, cloud_project: v1.gcp_project },
    naming: { workload_suffix: v1.k8s_workload_suffix, image_version_example: v1.image_version_example, image_version_mapping: v1.image_version_mapping },
    logs: { line_example: v1.log_line_example, notes: v1.log_level_note ? [v1.log_level_note] : undefined },
    budgets: { default_window: v1.default_window, max_window: v1.max_window, scan_limit_gb: v1.scan_limit_gbytes },
  };
}

export function migrateTeam(v1: V1): V1 {
  const { team, description, dt_owner, ado_project, owners, services, flows, external_deps = {}, known_issues } = v1;
  const own = Object.keys(external_deps).filter((name) => external_deps[name] === team);
  const filled = (value?: string) => (value === "por-completar" ? undefined : value);
  return {
    schema_version: 1,
    team,
    description,
    owner_tag: dt_owner,
    code_project: ado_project,
    contacts: { board: filled(owners?.ado_team), channel: filled(owners?.channel) },
    services: [
      ...services.map(({ ado_project, dt_service, k8s_workload, ...rest }: V1) => ({ ...rest, code_project: ado_project, telemetry_service: dt_service, workload: k8s_workload })),
      ...own.map((name) => ({ name })),
    ],
    flows,
    external_deps: Object.fromEntries(Object.entries(external_deps).filter(([name]) => !own.includes(name))),
    known_issues,
  };
}
