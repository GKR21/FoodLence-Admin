import React from "react";

export default function LoginArtwork() {
  return (
    <svg className="art" viewBox="0 0 440 400" aria-hidden="true">
      <defs>
        <pattern id="bars" width="13" height="40" patternUnits="userSpaceOnUse">
          <path fill="#123f34" d="M0 0h2v40H0zM4 0h5v40H4zM11 0h1v40h-1z" />
        </pattern>
      </defs>
      <g fill="none" stroke="#9de4b4" opacity=".22">
        <circle cx="220" cy="200" r="188" />
        <circle cx="220" cy="200" r="163" />
        <circle cx="220" cy="200" r="140" />
      </g>
      <g transform="rotate(-11 220 200)">
        <rect
          x="128"
          y="54"
          width="200"
          height="308"
          rx="24"
          fill="#052d29"
          opacity=".45"
        />
        <rect x="120" y="42" width="200" height="305" rx="20" fill="#c4ee8b" />
        <path d="M120 76h200v230H120z" fill="#fff6dc" />
        <path d="M120 191q110-139 200-48v83H120" fill="#ffbe59" />
        <circle cx="175" cy="152" r="35" fill="#f37554" />
        <path d="M120 162q62-3 132 63H120" fill="#379b6d" />
        <path d="M188 225q50-65 132-68v68" fill="#115849" />
        <path
          d="M214 187q-48-3-49-54 52 6 49 54M218 200q-12-81 66-97 7 81-66 97"
          fill="#cff387"
          stroke="#174e3e"
          strokeWidth="4"
        />
        <path
          d="M217 218q-5-37 45-86m-44 68-34-46"
          fill="none"
          stroke="#174e3e"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect x="150" y="244" width="140" height="38" fill="url(#bars)" />
        <path
          d="M141 60h158M141 327h158"
          stroke="#86b258"
          strokeWidth="3"
          strokeDasharray="3 4"
        />
      </g>
      <path
        d="M52 116V84q0-14 14-14h30m248 0h30q14 0 14 14v32M52 284v32q0 14 14 14h30m248 0h30q14 0 14-14v-32"
        fill="none"
        stroke="#d8ffd8"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M26 220H414"
        stroke="#c8ff86"
        strokeWidth="4"
        style={{ filter: "drop-shadow(0 0 7px #abff54)" }}
      />
      <circle
        cx="342"
        cy="264"
        r="37"
        fill="#cbfb96"
        stroke="#12483b"
        strokeWidth="6"
      />
      <path
        d="m328 264 10 10 18-21"
        fill="none"
        stroke="#12483b"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}
