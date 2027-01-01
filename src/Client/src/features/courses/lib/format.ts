// الرسوم بأرقام لاتينية ومنزلتين عشريتين كحد أقصى (decimal(18,2) في الباك)
const feesFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

export const formatFees = (value: number) => feesFormatter.format(value)
