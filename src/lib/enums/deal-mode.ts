// Which side of a new deal its creator takes.
export const DealModes = {
	Pay: 'pay',
	Receive: 'receive'
} as const;

export type DealMode = (typeof DealModes)[keyof typeof DealModes];
