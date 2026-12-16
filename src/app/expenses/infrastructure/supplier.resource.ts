import { BaseResource } from '../../shared/infrastructure/base-resource';
import { BaseResponse } from '../../shared/infrastructure/base-response';

/** JSON of a supplier (backend `SupplierResource`). `active` comes back from the API; it is never sent on update. */
export interface SupplierResource extends BaseResource {
  businessName: string;
  ruc: string | null;
  type: string;
  phone: string | null;
  active?: boolean;
}

/** Envelope for a supplier collection (the API returns a plain array). */
export interface SuppliersResponse extends BaseResponse {
  suppliers: SupplierResource[];
}
