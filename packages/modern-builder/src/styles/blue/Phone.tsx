import React from "react";
import { publication } from "../catalog.mjs";
import { blue, ink, sans, mono } from "../shared";

export const Phone: React.FC<{
  x?: number;
  y?: number;
  width?: number;
  rotateY?: number;
  rotateZ?: number;
  rotateX?: number;
  scale?: number;
  time?: number;
}> = ({
  x = 217,
  y = 555,
  width = 646,
  rotateY = 0,
  rotateZ = 0,
  rotateX = 0,
  scale = 1,
  time = 0,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width,
      height: width * 1.9,
      transform: `perspective(2100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
      transformStyle: "preserve-3d",
      transformOrigin: "50% 45%",
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: "0px -14px 0px 8px",
        borderRadius: 86,
        background:
          "linear-gradient(90deg,#92979c,#151515 18%,#b9bdc1 94%,#25272a)",
        transform: "translateZ(-12px)",
        boxShadow: "8px 25px 55px rgba(32,58,92,.23)",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: 81,
        padding: 12,
        background:
          "linear-gradient(110deg,#81868d,#17181b 17%,#050505 78%,#a6abb1)",
        boxShadow: "inset 0 0 0 2px #b5b7bb,0 45px 65px rgba(20,53,94,.13)",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -5,
          top: 180,
          width: 5,
          height: 79,
          background: "#7d8187",
          borderRadius: 4,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -5,
          top: 293,
          width: 5,
          height: 120,
          background: "#7d8187",
          borderRadius: 4,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -5,
          top: 285,
          width: 5,
          height: 150,
          background: "#6d7177",
          borderRadius: 4,
        }}
      />
      <div
        style={{
          height: "100%",
          width: "100%",
          borderRadius: 68,
          background: "#f8f9fc",
          overflow: "hidden",
          position: "relative",
          color: ink,
          fontFamily: sans,
        }}
      >
        <div
          style={{
            height: 72,
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "15px 35px 0",
            fontSize: 21,
            fontWeight: 700,
          }}
        >
          <span>9:41</span>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 16,
              translate: "-50% 0",
              width: 175,
              height: 44,
              borderRadius: 30,
              background: "#07080b",
            }}
          />
          <span style={{ fontSize: 19, letterSpacing: 3 }}>▮▮▮ ▰</span>
        </div>
        <div
          style={{
            margin: "15px 28px 0",
            height: 45,
            borderRadius: 24,
            background: "#eceff4",
            display: "grid",
            placeItems: "center",
            fontFamily: mono,
            fontSize: 18,
            color: "#5b6675",
          }}
        >
          alialf.substack.com
        </div>
        <div style={{ padding: "34px 33px 0" }}>
          <div style={{ fontSize: 38, fontWeight: 780, letterSpacing: -1.5 }}>
            Modern Builder
          </div>
          <div style={{ fontSize: 21, color: "#758092", marginTop: 10 }}>
            By Ali Alfredji
          </div>
          <div
            style={{
              marginTop: 27,
              borderRadius: 29,
              background: "linear-gradient(140deg,#3994ff,#0865ff 72%,#0346c6)",
              height: 250,
              padding: "28px 30px",
              color: "white",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                width: 320,
                height: 320,
                borderRadius: "50%",
                border: "45px solid rgba(255,255,255,.08)",
                right: -160,
                top: -85,
                rotate: `${time * 4}deg`,
              }}
            />
            <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: 3 }}>
              A FIELD NOTE
            </div>
            <div
              style={{
                fontSize: 48,
                fontWeight: 750,
                letterSpacing: -1.7,
                lineHeight: 1.05,
                marginTop: 17,
              }}
            >
              Build something
              <br />
              real.
            </div>
            <div
              style={{
                fontSize: 19,
                marginTop: 17,
                color: "rgba(255,255,255,.8)",
              }}
            >
              A first version is a place to start.
            </div>
          </div>
          <div
            style={{
              marginTop: 26,
              fontSize: 22,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>From the publication</span>
            <span style={{ fontSize: 17, color: blue }}>Read ↗</span>
          </div>
          {publication.articles.map((article, i) => (
            <div
              key={article.title}
              style={{
                marginTop: 18,
                background: "white",
                borderRadius: 20,
                padding: "21px 21px 23px",
                border: "1px solid #e4e9f1",
                boxShadow: "0 5px 13px rgba(18,46,80,.025)",
              }}
            >
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  letterSpacing: 2,
                  color: blue,
                }}
              >
                {article.label}
              </div>
              <div
                style={{
                  fontSize: i === 0 ? 27 : 25,
                  fontWeight: 700,
                  letterSpacing: -0.7,
                  lineHeight: 1.16,
                  marginTop: 9,
                }}
              >
                {article.title}
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 25,
            left: "50%",
            translate: "-50% 0",
            width: 205,
            height: 8,
            borderRadius: 10,
            background: "#16191e",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(118deg,rgba(255,255,255,.15),transparent 24%,transparent 67%,rgba(255,255,255,.06))",
          }}
        />
      </div>
    </div>
  </div>
);
