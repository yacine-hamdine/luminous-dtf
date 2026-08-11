export type OrderStatus = 'pending' | 'confirmed' | 'printing' | 'shipped' | 'delivered' | 'cancelled';

export type OrderItemType = 'garment' | 'dtf_roll';

export interface PrintArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DesignTransform {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
}

export interface Garment {
  id: string;
  name: string;
  type: string;
  basePrice: number;
  sizes: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
  variants?: GarmentColorVariant[];
}

export interface GarmentColorVariant {
  id: string;
  garmentId: string;
  colorName: string;
  colorHex: string;
  mockupImageUrl: string;
  printArea: PrintArea;
  stock: number;
  garment?: Garment;
}

export interface DTFRoll {
  id: string;
  name: string;
  widthCm: number;
  pricePerMeter: number;
  stockMeters: number;
  active: boolean;
}

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  wilaya: string;
  commune: string;
  address: string;
  status: OrderStatus;
  totalPrice: number;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  type: OrderItemType;
  garmentColorVariantId?: string | null;
  size?: string | null;
  quantity: number;
  unitPrice: number;
  designImageUrl?: string | null;
  previewImageUrl?: string | null;
  designTransform?: DesignTransform | null;
  dtfRollId?: string | null;
  meters?: number | null;
  garmentColorVariant?: GarmentColorVariant | null;
  dtfRoll?: DTFRoll | null;
}
