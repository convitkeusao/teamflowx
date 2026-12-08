type TeamflowWormProps = {
  className?: string;
};

export default function TeamflowWorm({ className }: TeamflowWormProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 96"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g>
        <path fill="#2578c4" d="M12 64h12V52h24V40h36v12h24v12h24V52h24V40h24v12h24v24h-24v8h-36V72h-24v12H84V72H60v12H36V72H12Z" />
        <g shapeRendering="crispEdges">
          <rect fill="#55b8ff" x="12" y="56" width="24" height="16" />
          <rect fill="#58d98a" x="36" y="44" width="24" height="28" />
          <rect fill="#bd83ff" x="60" y="32" width="24" height="40" />
          <rect fill="#ffad5c" x="84" y="44" width="24" height="28" />
          <rect fill="#ff8cbf" x="108" y="56" width="24" height="16" />
          <rect fill="#67d6d2" x="132" y="44" width="24" height="28" />
          <rect fill="#55b8ff" x="156" y="32" width="24" height="40" />
        </g>
        <g>
          <path fill="#2578c4" d="M180 28h8V12h8v16h16V8h8v24h8v12h8v28h-8v8h-40v-8h-12V40h4Z" />
          <path fill="#55b8ff" d="M180 28h8V12h8v16h16V8h8v24h8v12h8v20h-8v8h-40v-8h-12V40h4Z" />
          <path fill="#a5dcff" d="M188 28h24v8h-24Z" />
          <path fill="#2578c4" d="M188 8h12v8h-12Zm20-4h12v8h-12Z" />
          <ellipse cx="196" cy="47" rx="9" ry="12" fill="#fff" />
          <ellipse cx="220" cy="47" rx="9" ry="12" fill="#fff" />
          <ellipse cx="197" cy="48" rx="5" ry="7" fill="#133b63" />
          <ellipse cx="221" cy="48" rx="5" ry="7" fill="#133b63" />
          <path fill="#133b63" d="M204 56h12v4h-12Z" />
          <path fill="#b3deff" d="M184 52h8v4h-8Zm40 0h8v4h-8Z" />
        </g>
      </g>
    </svg>
  );
}
