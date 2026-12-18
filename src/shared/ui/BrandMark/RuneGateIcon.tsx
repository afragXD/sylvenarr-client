type RuneGateIconProps = {
	size?: number;
	className?: string;
};

/**
 * Геральдический знак Сильвенарра: готическая арка арены, кольцо астролябии и рубиновый кристалл.
 */
export const RuneGateIcon = ({ size = 28, className }: RuneGateIconProps) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 40 40"
		width={size}
		height={size}
		fill="none"
		aria-hidden="true"
		className={className}
		style={{ display: 'block', flexShrink: 0 }}
	>
		<path
			d="M7 35V14.5L20 4L33 14.5V35"
			stroke="currentColor"
			strokeWidth="1.8"
			strokeLinecap="square"
		/>
		<path
			d="M11.5 35V16.6L20 9.8L28.5 16.6V35"
			stroke="currentColor"
			strokeWidth="1.05"
			opacity="0.48"
		/>
		<circle cx="20" cy="21" r="6.8" stroke="currentColor" strokeWidth="1" opacity="0.55" />
		<path
			d="M20 13.2L24.6 21L20 28.8L15.4 21L20 13.2Z"
			fill="#9E1F24"
			stroke="#F0D28A"
			strokeWidth="1.2"
		/>
		<circle cx="20" cy="21" r="1.7" fill="#F0D28A" />
		<path d="M20 4V7.2M4.5 35H35.5" stroke="currentColor" strokeWidth="1.35" opacity="0.75" />
	</svg>
);
