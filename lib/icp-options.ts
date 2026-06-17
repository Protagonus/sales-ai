import { SelectOption } from '@/components/ui/select';

export const REVENUE_OPTIONS: SelectOption[] = [
  { value: 'Não faturamos',              label: 'Não faturamos' },
  { value: 'Até R$ 250 mil',             label: 'Até R$ 250 mil' },
  { value: 'R$ 250 mil – R$ 500 mil',    label: 'R$ 250 mil – R$ 500 mil' },
  { value: 'R$ 500 mil – R$ 1 milhão',   label: 'R$ 500 mil – R$ 1 milhão' },
  { value: 'R$ 1 milhão – R$ 5 milhões', label: 'R$ 1 milhão – R$ 5 milhões' },
  { value: 'R$ 5 milhões – R$ 20 milhões', label: 'R$ 5 milhões – R$ 20 milhões' },
  { value: 'Acima de R$ 20 milhões',     label: 'Acima de R$ 20 milhões' },
];
