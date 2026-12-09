"use client";

import { useState } from "react";
import Image from "next/image";
import { getPersona, type PersonaId } from "@/lib/personas";
import { cn } from "@/lib/utils/cn";

type PersonaAvatarProps = {
  personaId?: PersonaId;
  size?: number;
  className?: string;
  /** คลาสมุมโค้ง เช่น "rounded-full" (ค่าเริ่มต้น) หรือ "rounded-2xl" สำหรับโลโก้ */
  shapeClassName?: string;
};

/** รูปโปรตามตัวละคร — วางไฟล์จริงได้ที่ public/avatars/<id>.png (หรือ .jpg) */
export function PersonaAvatar({
  personaId,
  size = 28,
  className,
  shapeClassName = "rounded-full",
}: PersonaAvatarProps) {
  const persona = getPersona(personaId);
  const sources = [
    persona.avatar,
    persona.avatar.replace(/\.png$/i, ".jpg"),
  ] as const;
  const [index, setIndex] = useState(0);

  if (index >= sources.length) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "grid shrink-0 place-items-center border",
          persona.fallbackClassName,
          shapeClassName,
          className,
        )}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(10, Math.round(size * 0.42)),
        }}
      >
        {persona.fallbackLetter}
      </span>
    );
  }

  return (
    <Image
      src={sources[index]}
      alt={persona.name}
      width={size}
      height={size}
      onError={() => setIndex((i) => i + 1)}
      className={cn(
        "shrink-0 object-cover ring-1",
        persona.ringClassName,
        shapeClassName,
        className,
      )}
      style={{ width: size, height: size }}
    />
  );
}

type YuiAvatarProps = {
  size?: number;
  className?: string;
  shapeClassName?: string;
};

/** โลโก้/รูปโปรหลักของชมรม (ยูอิ) — ใช้กับ sidebar และหน้าใส่รหัสผ่าน */
export function YuiAvatar(props: YuiAvatarProps) {
  return <PersonaAvatar personaId="yui" {...props} />;
}
