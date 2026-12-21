export interface DashboardOperation {
  id: string;
  op_name: string;
  default_rate: number;
}

export const DASHBOARD_OPERATIONS: DashboardOperation[] = [
  { id: 'op-1', op_name: 'OVERLOCK FRONT POCKET', default_rate: 1.2 },
  { id: 'op-2', op_name: 'POCKET FRONT DOUBLE ZIPPER', default_rate: 5.0 },
  { id: 'op-3', op_name: 'SIDE POCKET BRAND LABEL TAKING', default_rate: 1.5 },
  { id: 'op-4', op_name: 'FRONT RISE COVER SEAM', default_rate: 0.55 },
  { id: 'op-5', op_name: 'OVERLOCK BACK YOKE', default_rate: 1.0 },
  { id: 'op-6', op_name: 'BACK YOKE TOP STITCH', default_rate: 1.0 },
  { id: 'op-7', op_name: 'OVERLOCK BACK RISE', default_rate: 0.8 },
  { id: 'op-8', op_name: 'SIZE LABEL ATTACH', default_rate: 0.5 },
  { id: 'op-9', op_name: 'BACK RISE COVER SEAM', default_rate: 0.55 },
  { id: 'op-10', op_name: 'SIDE JOINT', default_rate: 2.5 },
  { id: 'op-11', op_name: 'OVERLOCK SIDE', default_rate: 1.3 },
  { id: 'op-12', op_name: 'OVERLOCK SIDE SHORT', default_rate: 0.8 },
  { id: 'op-13', op_name: 'SIDE COVER SEAM', default_rate: 1.3 },
  { id: 'op-14', op_name: 'SIDE COVER SEAM SHORT', default_rate: 0.8 },
  { id: 'op-15', op_name: 'ELASTIC CUTTING', default_rate: 0.25 },
  { id: 'op-16', op_name: 'ELASTIC JOINT', default_rate: 0.5 },
  { id: 'op-17', op_name: 'BUTTON HOLE MARKING', default_rate: 0.2 },
  { id: 'op-18', op_name: 'BUTTON HOLE', default_rate: 0.8 },
  { id: 'op-19', op_name: 'BELT JOINT', default_rate: 0.6 },
  { id: 'op-20', op_name: 'RIB JOINT', default_rate: 0.8 },
  { id: 'op-21', op_name: 'RIB TURN', default_rate: 0.3 },
  { id: 'op-22', op_name: 'WAIST BAND MAKING', default_rate: 1.5 },
  { id: 'op-23', op_name: 'BELT ATTACH', default_rate: 2.5 },
  { id: 'op-24', op_name: 'OVERLOCK INSEAM', default_rate: 1.2 },
  { id: 'op-25', op_name: 'OVERLOCK INSEAM SHORT', default_rate: 0.8 },
  { id: 'op-26', op_name: 'OVERLOCK WAIST BAND', default_rate: 1.0 },
  { id: 'op-27', op_name: 'RIB ATTACH', default_rate: 1.3 },
  { id: 'op-28', op_name: 'WAIST BELT KANSAI', default_rate: 1.25 },
  { id: 'op-29', op_name: 'WAIST BAND COVER SEAM TOP STITCH', default_rate: 1.25 },
  { id: 'op-30', op_name: 'BOTTOM HEM', default_rate: 1.5 },
  { id: 'op-31', op_name: 'PICS PALTI', default_rate: 0.2 },
  { id: 'op-32', op_name: 'DORIE FIDING', default_rate: 0.5 },
  { id: 'op-33', op_name: 'BARTEK (EXTRA)', default_rate: 0.15 },
];
