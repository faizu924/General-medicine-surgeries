export interface HospitalIntegrationEndpoints {
  auth: '/api/v1/auth';
  frontDesk: '/api/v1/front-desk';
  emr: '/api/v1/emr';
  laboratory: '/api/v1/lab';
  radiology: '/api/v1/radiology';
  pharmacy: '/api/v1/pharmacy';
  operatingTheatre: '/api/v1/ot';
  ipd: '/api/v1/ipd';
  billing: '/api/v1/billing';
}

export const HOSPITAL_API_ENDPOINTS: HospitalIntegrationEndpoints = {
  auth: '/api/v1/auth',
  frontDesk: '/api/v1/front-desk',
  emr: '/api/v1/emr',
  laboratory: '/api/v1/lab',
  radiology: '/api/v1/radiology',
  pharmacy: '/api/v1/pharmacy',
  operatingTheatre: '/api/v1/ot',
  ipd: '/api/v1/ipd',
  billing: '/api/v1/billing',
};

export interface IntegrationDispatchResult {
  ok: boolean;
  referenceId: string;
  module: keyof HospitalIntegrationEndpoints;
  message: string;
}

export function dispatchHospitalEvent(
  module: keyof HospitalIntegrationEndpoints,
  action: string
): IntegrationDispatchResult {
  return {
    ok: true,
    referenceId: `${module.toUpperCase()}-${Date.now().toString().slice(-6)}`,
    module,
    message: `${action} synced with ${module} workflow`,
  };
}
