"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Compass,
  Headphones,
  Images,
  MessageCircleQuestion,
  MousePointerClick,
  Navigation,
  RotateCcw,
  X,
} from "lucide-react";
import { GalleryArtwork } from "@/components/GalleryArtwork";
import { useLibrary } from "@/context/LibraryContext";
import { getBookShelfZone } from "@/lib/librarian-bot";
import { getMediaBlob, isIndexedDbRef } from "@/lib/media-store";
import type { Book, GalleryItem } from "@/types/library";

export type ZoneId =
  | "lobby"
  | "zona-a"
  | "zona-b"
  | "zona-c"
  | "audiobook"
  | "baca"
  | "galeri";

interface ZoneMeta {
  id: ZoneId;
  label: string;
  shortLabel: string;
  description: string;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  mapPercent: { x: number; y: number };
}

export const LIBRARY_ZONES: ZoneMeta[] = [
  {
    id: "lobby",
    label: "Lobby & Meja Pustakawan",
    shortLabel: "Lobby",
    description:
      "Pintu masuk utama perpustakaan Kicchiev dan meja layanan Tanya Pustakawan.",
    camPos: [0, 1.68, 10.2],
    lookAt: [0, 1.4, 5.2],
    mapPercent: { x: 50, y: 84 },
  },
  {
    id: "baca",
    label: "Area Baca Tengah",
    shortLabel: "Area Baca",
    description:
      "Meja kayu ek dengan lampu baca hangat dan akses Wi-Fi untuk membaca tenang.",
    camPos: [0, 1.68, 2.8],
    lookAt: [0, 1.2, -1.6],
    mapPercent: { x: 50, y: 54 },
  },
  {
    id: "zona-a",
    label: "Zona A: Sastra, Sejarah & Budaya",
    shortLabel: "Zona A",
    description:
      "Sayap kiri berisi rak koleksi sastra klasik, sejarah Nusantara, dan arsip budaya.",
    camPos: [-6.4, 1.68, 2.0],
    lookAt: [-11.5, 1.6, 1.5],
    mapPercent: { x: 20, y: 55 },
  },
  {
    id: "zona-b",
    label: "Zona B: Teknologi, Sains & Filsafat",
    shortLabel: "Zona B",
    description:
      "Sayap kanan memuat buku teknologi web, kecerdasan buatan, sains, dan psikologi.",
    camPos: [6.4, 1.68, 2.0],
    lookAt: [11.5, 1.6, 1.5],
    mapPercent: { x: 80, y: 55 },
  },
  {
    id: "zona-c",
    label: "Zona C: Bisnis, Desain & Pengembangan Diri",
    shortLabel: "Zona C",
    description:
      "Rak belakang kiri dengan koleksi tipografi editorial, ilustrasi, bisnis, dan karier.",
    camPos: [-6.4, 1.68, -5.8],
    lookAt: [-11.5, 1.6, -6.4],
    mapPercent: { x: 20, y: 26 },
  },
  {
    id: "audiobook",
    label: "Pojok Audiobook & Ruang Dengar",
    shortLabel: "Audiobook",
    description:
      "Bilik akustik nyaman di belakang kanan untuk mendengarkan koleksi Audiobook.",
    camPos: [6.4, 1.68, -5.8],
    lookAt: [11.0, 1.5, -6.5],
    mapPercent: { x: 80, y: 26 },
  },
  {
    id: "galeri",
    label: "Dinding Pameran Galeri & Citra Diam",
    shortLabel: "Galeri",
    description:
      "Ruang pamer dinding utara yang menampilkan foto bersejarah, ilustrasi, dan citra diam.",
    camPos: [0, 1.68, -7.2],
    lookAt: [0, 2.0, -12.4],
    mapPercent: { x: 50, y: 12 },
  },
];

function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#EAE1D5";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#D8CCB9";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createSignTexture(
  title: string,
  subtitle: string,
  bg = "#6B5850",
  fg = "#AEDDBB"
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = fg;
  ctx.font = "bold 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 256, 74);
  ctx.fillStyle = "#F7FBF8";
  ctx.font = "600 20px sans-serif";
  ctx.fillText(subtitle, 256, 118);
  return new THREE.CanvasTexture(canvas);
}

function createGalleryPlateCanvasAndTexture(item: GalleryItem): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 270;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle =
    item.palette?.bg || (item.era === "bersejarah" ? "#5B4A41" : "#385742");
  ctx.fillRect(0, 0, 360, 270);

  ctx.strokeStyle = item.era === "bersejarah" ? "#EADFCB" : "#AEDDBB";
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 332, 242);

  // Decorative archival horizon / motif
  ctx.fillStyle =
    item.era === "bersejarah"
      ? "rgba(234,223,203,0.18)"
      : "rgba(174,221,187,0.22)";
  ctx.beginPath();
  ctx.arc(180, 108, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#F7FBF8";
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "center";
  const words = item.title.split(" ").slice(0, 5).join(" ");
  ctx.fillText(words, 180, 185);

  ctx.fillStyle = "#AEDDBB";
  ctx.font = "bold 13px monospace";
  ctx.fillText(`${item.callNumber} • ${item.yearLabel}`, 180, 215);

  return { canvas, ctx, texture: new THREE.CanvasTexture(canvas) };
}

function yawPitchFromLook(
  pos: [number, number, number],
  target: [number, number, number]
): { yaw: number; pitch: number } {
  const dx = target[0] - pos[0];
  const dy = target[1] - pos[1];
  const dz = target[2] - pos[2];
  const horiz = Math.sqrt(dx * dx + dz * dz) || 0.001;
  // In Three.js YXZ order, camera faces -Z when yaw=0
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.atan2(dy, horiz);
  return { yaw, pitch };
}

export function VirtualLibrary3D({
  initialZone = "lobby",
}: {
  initialZone?: ZoneId;
}) {
  const { books, galleryItems, getBookAvailability } = useLibrary();

  const mountRef = useRef<HTMLDivElement>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const moveHoldRef = useRef<{
    forward: boolean;
    backward: boolean;
    left: boolean;
    right: boolean;
    turnLeft: boolean;
    turnRight: boolean;
  }>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    turnLeft: false,
    turnRight: false,
  });

  const startZone =
    LIBRARY_ZONES.find((z) => z.id === initialZone) || LIBRARY_ZONES[0];
  const initialLookAngles = yawPitchFromLook(startZone.camPos, startZone.lookAt);

  const [activeZoneId, setActiveZoneId] = useState<ZoneId>(startZone.id);
  const [selectedZone, setSelectedZone] = useState<ZoneMeta | null>(startZone);
  const [selectedGallery, setSelectedGallery] = useState<GalleryItem | null>(
    null
  );
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [playerMapPos, setPlayerMapPos] = useState<{
    xPct: number;
    yPct: number;
    yawDeg: number;
  }>({
    xPct: startZone.mapPercent.x,
    yPct: startZone.mapPercent.y,
    yawDeg: (-initialLookAngles.yaw * 180) / Math.PI,
  });

  // Camera glide target ref
  const glideRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetYaw: number;
    targetPitch: number;
  }>({
    active: false,
    targetPos: new THREE.Vector3(...startZone.camPos),
    targetYaw: 0,
    targetPitch: 0,
  });

  const zoneBooksMap = useMemo(() => {
    const map: Record<ZoneId, Book[]> = {
      lobby: [],
      "zona-a": [],
      "zona-b": [],
      "zona-c": [],
      audiobook: books.filter((b) => b.hasAudiobook),
      baca: books.slice(0, 4),
      galeri: [],
    };
    for (const b of books) {
      const { zoneId } = getBookShelfZone(b.category);
      if (zoneId === "zona-a") map["zona-a"].push(b);
      else if (zoneId === "zona-b") map["zona-b"].push(b);
      else map["zona-c"].push(b);
    }
    return map;
  }, [books]);

  const teleportToZone = (zone: ZoneMeta) => {
    setActiveZoneId(zone.id);
    setSelectedZone(zone);
    setSelectedGallery(null);
    const { yaw, pitch } = yawPitchFromLook(zone.camPos, zone.lookAt);
    glideRef.current = {
      active: true,
      targetPos: new THREE.Vector3(...zone.camPos),
      targetYaw: yaw,
      targetPitch: pitch,
    };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#E8F2EC");
    scene.fog = new THREE.Fog("#E8F2EC", 18, 42);

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 80);
    camera.rotation.order = "YXZ";
    const initZone =
      LIBRARY_ZONES.find((z) => z.id === initialZone) || LIBRARY_ZONES[0];
    camera.position.set(...initZone.camPos);
    const initAngles = yawPitchFromLook(initZone.camPos, initZone.lookAt);
    let yaw = initAngles.yaw;
    let pitch = initAngles.pitch;
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      const t = window.setTimeout(() => setWebglError(true), 0);
      return () => window.clearTimeout(t);
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight("#FFF9F0", 0.9);
    scene.add(ambient);

    const sunLight = new THREE.DirectionalLight("#FFF5E4", 0.9);
    sunLight.position.set(6, 14, 8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    scene.add(sunLight);

    const warmPoints: [number, number, number][] = [
      [0, 3.6, 5.5],
      [0, 3.6, -1.5],
      [-9, 3.6, 1.5],
      [9, 3.6, 1.5],
      [0, 3.6, -9.5],
    ];
    for (const [lx, ly, lz] of warmPoints) {
      const pt = new THREE.PointLight("#FFE6BA", 0.65, 16);
      pt.position.set(lx, ly, lz);
      scene.add(pt);
    }

    // Track clickable meshes
    const interactiveMeshes: THREE.Object3D[] = [];
    const disposableTextures: THREE.Texture[] = [];
    const createdBlobUrls: string[] = [];
    let effectCancelled = false;

    const registerClickable = (
      obj: THREE.Object3D,
      payload: { zoneId: ZoneId; label: string; galleryItem?: GalleryItem }
    ) => {
      obj.userData = payload;
      interactiveMeshes.push(obj);
    };

    // Floor & Rug
    const floorTex = createFloorTexture();
    disposableTextures.push(floorTex);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 28),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(4.3, 4.3, 0.02, 48),
      new THREE.MeshStandardMaterial({ color: "#AEDDBB", roughness: 0.95 })
    );
    rug.position.set(0, 0.012, -1.5);
    rug.receiveShadow = true;
    scene.add(rug);

    // Walls (Room bounds: x in [-15.5, 15.5], z in [-13.5, 13.5])
    const wallMat = new THREE.MeshStandardMaterial({
      color: "#F4F9F5",
      roughness: 0.9,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: "#6B5850",
      roughness: 0.7,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: "#7A5E4E",
      roughness: 0.65,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: "#4A3C36",
      roughness: 0.6,
    });
    const mintMat = new THREE.MeshStandardMaterial({
      color: "#84BE96",
      roughness: 0.5,
    });

    const addWall = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number
    ) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      wall.position.set(x, y, z);
      wall.receiveShadow = true;
      scene.add(wall);

      const baseboard = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.02, 0.35, d + 0.02),
        trimMat
      );
      baseboard.position.set(x, 0.175, z);
      scene.add(baseboard);
    };

    addWall(31, 5.2, 0.4, 0, 2.6, -13.5); // Back (North) wall - Gallery wall
    addWall(31, 5.2, 0.4, 0, 2.6, 13.5); // South entrance wall
    addWall(0.4, 5.2, 27, -15.5, 2.6, 0); // West wall
    addWall(0.4, 5.2, 27, 15.5, 2.6, 0); // East wall

    // Ceiling rafters
    for (let rz = -10; rz <= 10; rz += 5) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(31, 0.28, 0.35), darkWoodMat);
      beam.position.set(0, 5.05, rz);
      scene.add(beam);
    }

    // Helper: Build a Bookshelf with colorful 3D books
    const bookColors = [
      "#6B5850",
      "#385742",
      "#C98A2E",
      "#A64438",
      "#3F4957",
      "#84BE96",
      "#4A3C36",
    ];

    const buildBookshelf = (
      x: number,
      z: number,
      rotY: number,
      zoneId: ZoneId,
      label: string
    ) => {
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = rotY;

      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 0.65), woodMat);
      frame.position.y = 1.3;
      frame.castShadow = true;
      frame.receiveShadow = true;
      group.add(frame);

      // Shelves & colorful books
      for (let level = 0; level < 4; level++) {
        const sy = 0.42 + level * 0.56;
        const plank = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.06, 0.68),
          darkWoodMat
        );
        plank.position.set(0, sy, 0.02);
        group.add(plank);

        for (let b = 0; b < 11; b++) {
          const bh = 0.34 + ((b * 7 + level * 3) % 10) * 0.012;
          const bookMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, bh, 0.42),
            new THREE.MeshStandardMaterial({
              color: bookColors[(b + level) % bookColors.length],
              roughness: 0.7,
            })
          );
          bookMesh.position.set(-1.32 + b * 0.26, sy + bh / 2 + 0.03, 0.14);
          group.add(bookMesh);
        }
      }

      // Click hitbox
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 2.7, 0.8),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      hitbox.position.y = 1.35;
      registerClickable(hitbox, { zoneId, label });
      group.add(hitbox);

      scene.add(group);
    };

    // Zone A Shelves (West Wing)
    buildBookshelf(-11.8, 4.2, Math.PI / 2, "zona-a", "Rak Zona A: Sastra & Sejarah");
    buildBookshelf(-11.8, -0.4, Math.PI / 2, "zona-a", "Rak Zona A: Budaya Nusantara");

    // Zone C Shelf (North-West Wing)
    buildBookshelf(-11.8, -6.5, Math.PI / 2, "zona-c", "Rak Zona C: Bisnis & Desain");

    // Zone B Shelves (East Wing)
    buildBookshelf(11.8, 4.2, -Math.PI / 2, "zona-b", "Rak Zona B: Teknologi & AI");
    buildBookshelf(11.8, -0.4, -Math.PI / 2, "zona-b", "Rak Zona B: Sains & Psikologi");

    // Zone Signs above wings
    const addSign = (
      title: string,
      sub: string,
      x: number,
      y: number,
      z: number,
      rotY: number
    ) => {
      const tex = createSignTexture(title, sub);
      disposableTextures.push(tex);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.9, 0.1),
        new THREE.MeshStandardMaterial({ map: tex })
      );
      sign.position.set(x, y, z);
      sign.rotation.y = rotY;
      scene.add(sign);
    };

    addSign("ZONA A", "Sastra, Sejarah & Budaya", -11.8, 3.35, 1.9, Math.PI / 2);
    addSign("ZONA B", "Teknologi, Sains & Filsafat", 11.8, 3.35, 1.9, -Math.PI / 2);
    addSign("ZONA C", "Bisnis, Desain & Karier", -11.8, 3.35, -6.5, Math.PI / 2);
    addSign("POJOK AUDIOBOOK", "Ruang Dengar Digital", 11.4, 3.35, -6.5, -Math.PI / 2);

    // Lobby Librarian Desk
    const deskGroup = new THREE.Group();
    deskGroup.position.set(0, 0, 5.5);
    const deskBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.3), woodMat);
    deskBase.position.y = 0.525;
    deskBase.castShadow = true;
    deskGroup.add(deskBase);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 1.5), mintMat);
    deskTop.position.y = 1.08;
    deskGroup.add(deskTop);
    const monitor = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.55, 0.08),
      darkWoodMat
    );
    monitor.position.set(-0.6, 1.45, 0);
    deskGroup.add(monitor);

    const lobbyTex = createSignTexture("TANYA PUSTAKAWAN", "Meja Layanan & Referensi");
    disposableTextures.push(lobbyTex);
    const lobbySign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.9, 0.1),
      new THREE.MeshStandardMaterial({ map: lobbyTex })
    );
    lobbySign.position.set(0, 2.7, 0);
    deskGroup.add(lobbySign);

    const deskHit = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 2.6, 1.7),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    deskHit.position.y = 1.3;
    registerClickable(deskHit, {
      zoneId: "lobby",
      label: "Meja Pustakawan (Tanya Pustakawan)",
    });
    deskGroup.add(deskHit);
    scene.add(deskGroup);

    // Central Reading Tables & Lamps
    const buildReadingTable = (tx: number, tz: number) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.4), woodMat);
      top.position.y = 0.78;
      top.castShadow = true;
      tg.add(top);

      for (const lx of [-1.2, 1.2]) {
        for (const lz of [-0.55, 0.55]) {
          const leg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.76, 8),
            darkWoodMat
          );
          leg.position.set(lx, 0.38, lz);
          tg.add(leg);
        }
      }

      // Reading lamp
      const lampStand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.08, 0.42, 10),
        darkWoodMat
      );
      lampStand.position.set(0, 1.04, 0);
      tg.add(lampStand);
      const lampShade = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.22, 12),
        new THREE.MeshStandardMaterial({
          color: "#AEDDBB",
          emissive: "#5B8E6D",
          emissiveIntensity: 0.35,
        })
      );
      lampShade.position.set(0, 1.28, 0);
      tg.add(lampShade);

      // Chairs
      for (const cz of [-1.0, 1.0]) {
        const chair = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.45, 0.5),
          mintMat
        );
        chair.position.set(0, 0.24, cz);
        tg.add(chair);
      }

      const tableHit = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 1.5, 2.2),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      tableHit.position.y = 0.8;
      registerClickable(tableHit, {
        zoneId: "baca",
        label: "Area Baca Tengah",
      });
      tg.add(tableHit);
      scene.add(tg);
    };

    buildReadingTable(-2.2, -1.5);
    buildReadingTable(2.2, -1.5);

    // Audiobook Pod (North-East)
    const audioGroup = new THREE.Group();
    audioGroup.position.set(11.0, 0, -6.5);
    const podBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 0.14, 28),
      mintMat
    );
    podBase.position.y = 0.07;
    audioGroup.add(podBase);
    const podTotem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.42, 1.8, 16),
      darkWoodMat
    );
    podTotem.position.y = 0.95;
    audioGroup.add(podTotem);
    const podRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.08, 12, 24),
      new THREE.MeshStandardMaterial({
        color: "#AEDDBB",
        emissive: "#4D8A61",
        emissiveIntensity: 0.4,
      })
    );
    podRing.position.y = 2.05;
    audioGroup.add(podRing);
    const audioHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 2.4, 16),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    audioHit.position.y = 1.2;
    registerClickable(audioHit, {
      zoneId: "audiobook",
      label: "Pojok Audiobook Kicchiev",
    });
    audioGroup.add(audioHit);
    scene.add(audioGroup);

    // Decorative Indoor Plants
    const addPlant = (px: number, pz: number) => {
      const pg = new THREE.Group();
      pg.position.set(px, 0, pz);
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.24, 0.45, 14),
        trimMat
      );
      pot.position.y = 0.225;
      pg.add(pot);
      const foliage = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.48, 0),
        new THREE.MeshStandardMaterial({ color: "#385742", roughness: 0.85 })
      );
      foliage.position.y = 0.82;
      pg.add(foliage);
      scene.add(pg);
    };

    addPlant(-5.5, 5.5);
    addPlant(5.5, 5.5);
    addPlant(-5.5, -8.8);
    addPlant(5.5, -8.8);

    // North Wall Gallery Exhibition Frames (linked to real galleryItems!)
    const gallerySignTex = createSignTexture(
      "GALERI ARSIP & CITRA DIAM",
      "Klik karya untuk detail bibliografi",
      "#385742",
      "#AEDDBB"
    );
    disposableTextures.push(gallerySignTex);
    const galHeader = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.95, 0.12),
      new THREE.MeshStandardMaterial({ map: gallerySignTex })
    );
    galHeader.position.set(0, 4.05, -13.22);
    scene.add(galHeader);

    const showcaseItems = galleryItems.slice(0, 6);
    const startX = -((showcaseItems.length - 1) * 3.8) / 2;
    showcaseItems.forEach((item, idx) => {
      const fx = startX + idx * 3.8;
      const frameGroup = new THREE.Group();
      frameGroup.position.set(fx, 2.05, -13.2);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 2.05, 0.12),
        darkWoodMat
      );
      frameGroup.add(border);

      const { canvas, ctx, texture: plateTex } =
        createGalleryPlateCanvasAndTexture(item);
      disposableTextures.push(plateTex);

      if (item.imageSrc) {
        const loadFrameImage = async () => {
          let srcToLoad = item.imageSrc!;
          if (isIndexedDbRef(srcToLoad)) {
            const blob = await getMediaBlob(srcToLoad);
            if (!blob || effectCancelled) return;
            srcToLoad = URL.createObjectURL(blob);
            createdBlobUrls.push(srcToLoad);
          }
          if (effectCancelled) return;
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            if (effectCancelled) return;
            ctx.fillStyle = "#2A221E";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 10, 10, canvas.width - 20, canvas.height - 20);
            ctx.strokeStyle = item.era === "bersejarah" ? "#EADFCB" : "#AEDDBB";
            ctx.lineWidth = 4;
            ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
            plateTex.needsUpdate = true;
          };
          img.src = srcToLoad;
        };
        void loadFrameImage();
      }

      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(2.42, 1.8),
        new THREE.MeshStandardMaterial({ map: plateTex })
      );
      art.position.z = 0.07;
      registerClickable(art, {
        zoneId: "galeri",
        label: `Karya Galeri: ${item.title}`,
        galleryItem: item,
      });
      frameGroup.add(art);
      scene.add(frameGroup);
    });

    // Interaction: Drag to look, click to inspect, WASD/Arrows to walk
    let isDragging = false;
    let movedDist = 0;
    let prevX = 0;
    let prevY = 0;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const clearInputs = () => {
      keysRef.current = {};
      moveHoldRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        turnLeft: false,
        turnRight: false,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      movedDist = 0;
      prevX = e.clientX;
      prevY = e.clientY;
      glideRef.current.active = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        movedDist += Math.abs(dx) + Math.abs(dy);
        prevX = e.clientX;
        prevY = e.clientY;

        yaw -= dx * 0.0045;
        pitch = Math.max(-0.65, Math.min(0.65, pitch - dy * 0.0038));
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;
      } else {
        const insideCanvas =
          e.target === renderer.domElement &&
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        if (!insideCanvas) {
          setHoveredLabel(null);
          renderer.domElement.style.cursor = "grab";
          return;
        }
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0 && hits[0].distance < 22) {
          setHoveredLabel(hits[0].object.userData.label || null);
          renderer.domElement.style.cursor = "pointer";
        } else {
          setHoveredLabel(null);
          renderer.domElement.style.cursor = "grab";
        }
      }
    };

    const onPointerLeave = () => {
      if (!isDragging) {
        setHoveredLabel(null);
        renderer.domElement.style.cursor = "grab";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      moveHoldRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        turnLeft: false,
        turnRight: false,
      };
      if (!isDragging) return;
      isDragging = false;
      if (movedDist < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const data = hits[0].object.userData as {
            zoneId: ZoneId;
            galleryItem?: GalleryItem;
          };
          const matchedZone =
            LIBRARY_ZONES.find((z) => z.id === data.zoneId) || null;
          setActiveZoneId(data.zoneId);
          setSelectedZone(matchedZone);
          setSelectedGallery(data.galleryItem || null);
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        e.preventDefault();
      }
      glideRef.current.active = false;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearInputs);
    window.addEventListener("resize", onResize);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => onResize())
        : null;
    resizeObserver?.observe(container);

    // Animation loop
    let animId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (glideRef.current.active) {
        camera.position.lerp(glideRef.current.targetPos, 0.12);
        const yawDiff = Math.atan2(
          Math.sin(glideRef.current.targetYaw - yaw),
          Math.cos(glideRef.current.targetYaw - yaw)
        );
        yaw += yawDiff * 0.12;
        pitch += (glideRef.current.targetPitch - pitch) * 0.12;
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;
        if (
          camera.position.distanceTo(glideRef.current.targetPos) < 0.08 &&
          Math.abs(yawDiff) < 0.015
        ) {
          glideRef.current.active = false;
        }
      } else {
        const keys = keysRef.current;
        const hold = moveHoldRef.current;
        const speed = 5.4 * dt;
        const turnSpeed = 1.9 * dt;

        if (keys["q"] || hold.turnLeft) yaw += turnSpeed;
        if (keys["e"] || hold.turnRight) yaw -= turnSpeed;
        camera.rotation.y = yaw;

        const forwardX = -Math.sin(yaw);
        const forwardZ = -Math.cos(yaw);
        const rightX = Math.cos(yaw);
        const rightZ = -Math.sin(yaw);

        let moveX = 0;
        let moveZ = 0;
        if (keys["w"] || keys["arrowup"] || hold.forward) {
          moveX += forwardX;
          moveZ += forwardZ;
        }
        if (keys["s"] || keys["arrowdown"] || hold.backward) {
          moveX -= forwardX;
          moveZ -= forwardZ;
        }
        if (keys["a"] || keys["arrowleft"] || hold.left) {
          moveX -= rightX;
          moveZ -= rightZ;
        }
        if (keys["d"] || keys["arrowright"] || hold.right) {
          moveX += rightX;
          moveZ += rightZ;
        }

        if (moveX !== 0 || moveZ !== 0) {
          const len = Math.hypot(moveX, moveZ);
          const nextX = Math.max(
            -14.2,
            Math.min(14.2, camera.position.x + (moveX / len) * speed)
          );
          const nextZ = Math.max(
            -11.8,
            Math.min(12.2, camera.position.z + (moveZ / len) * speed)
          );
          camera.position.x = nextX;
          camera.position.z = nextZ;
        }
      }

      hudTick += dt;
      if (hudTick > 0.12) {
        hudTick = 0;
        const xPct = Math.max(
          5,
          Math.min(95, ((camera.position.x + 15.5) / 31) * 100)
        );
        const yPct = Math.max(
          5,
          Math.min(95, ((camera.position.z + 13.5) / 27) * 100)
        );
        setPlayerMapPos({
          xPct,
          yPct,
          yawDeg: (-yaw * 180) / Math.PI,
        });
      }

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      effectCancelled = true;
      cancelAnimationFrame(animId);
      resizeObserver?.disconnect();
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearInputs);
      window.removeEventListener("resize", onResize);
      for (const tex of disposableTextures) {
        tex.dispose();
      }
      for (const url of createdBlobUrls) {
        URL.revokeObjectURL(url);
      }
      renderer.dispose();
    };
  }, [galleryItems, initialZone]);

  const setHold = (
    dir: keyof typeof moveHoldRef.current,
    active: boolean
  ) => {
    glideRef.current.active = false;
    moveHoldRef.current[dir] = active;
  };

  return (
    <div className="space-y-5">
      {/* Zone Quick Teleport Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A3C36] mr-1">
          <Navigation className="w-3.5 h-3.5 text-[#385742]" />
          Pindah Cepat ke Zona:
        </span>
        {LIBRARY_ZONES.map((z) => {
          const active = activeZoneId === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => teleportToZone(z)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                active
                  ? "bg-[#AEDDBB] border-[#84BE96] text-[#234730]"
                  : "bg-white border-[#D7E6DC] text-[#6B5850] hover:bg-[#EDF6EF]"
              }`}
            >
              {z.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Main 3D Viewport + Side Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* 3D Canvas Container or 2D Floor Plan Fallback */}
        <div className="xl:col-span-8 relative rounded-3xl overflow-hidden border-2 border-[#D7E6DC] bg-[#DCE8E0] shadow-md">
          {webglError ? (
            <div className="w-full min-h-[460px] sm:min-h-[540px] bg-[#2F2622] text-[#F7FBF8] p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#AEDDBB] text-[#234730] text-xs font-bold">
                  <Compass className="w-3.5 h-3.5" />
                  Mode Denah Interaktif 2D
                </span>
                <p className="text-xs text-[#F7FBF8]/80">
                  Perangkat Anda tidak mendukung WebGL 3D. Klik titik zona di
                  denah untuk melihat koleksi buku & pameran galeri.
                </p>
              </div>
              <div className="relative flex-1 min-h-[300px] rounded-2xl bg-[#3B302B] border border-[#AEDDBB]/30">
                {LIBRARY_ZONES.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => teleportToZone(z)}
                    style={{
                      left: `${z.mapPercent.x}%`,
                      top: `${z.mapPercent.y}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                      activeZoneId === z.id
                        ? "bg-[#AEDDBB] border-white text-[#234730] scale-105 shadow-lg"
                        : "bg-[#6B5850] border-[#AEDDBB]/50 text-[#F7FBF8] hover:bg-[#AEDDBB] hover:text-[#234730]"
                    }`}
                  >
                    {z.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div
                ref={mountRef}
                className="w-full h-[460px] sm:h-[540px] select-none touch-none"
              />

              {/* Top-left instructions & hover tooltip */}
              <div className="absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
                <div className="px-3.5 py-2 rounded-2xl bg-[#4A3C36]/85 backdrop-blur-xs text-[#F7FBF8] text-[11px] space-y-0.5 max-w-xs">
                  <p className="font-bold text-[#AEDDBB] flex items-center gap-1.5">
                    <MousePointerClick className="w-3.5 h-3.5" />
                    Kontrol Jelajah 3D
                  </p>
                  <p>
                    <strong>WASD / Panah</strong> berjalan • <strong>Seret layar</strong> putar kamera • <strong>Klik rak/karya</strong> lihat detail.
                  </p>
                </div>

                {hoveredLabel && (
                  <div className="px-3.5 py-1.5 rounded-full bg-[#AEDDBB] border border-[#84BE96] text-[#234730] text-xs font-bold shadow-md">
                    Klik: {hoveredLabel}
                  </div>
                )}
              </div>

              {/* Bottom-left Minimap Radar */}
              <div className="absolute bottom-3 left-3 w-36 h-32 rounded-2xl bg-[#4A3C36]/88 backdrop-blur-xs border border-[#AEDDBB]/40 p-2 text-white hidden sm:block">
                <div className="flex items-center justify-between text-[9px] font-bold text-[#AEDDBB] mb-1">
                  <span className="flex items-center gap-1">
                    <Compass className="w-3 h-3" />
                    DENAH 2D
                  </span>
                  <span>LT. 1</span>
                </div>
                <div className="relative w-full h-[88px] rounded-xl bg-[#2F2622] border border-white/15 overflow-hidden">
                  {LIBRARY_ZONES.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => teleportToZone(z)}
                      title={z.label}
                      style={{
                        left: `${z.mapPercent.x}%`,
                        top: `${z.mapPercent.y}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border cursor-pointer transition ${
                        activeZoneId === z.id
                          ? "bg-[#AEDDBB] border-white scale-125"
                          : "bg-white/45 border-white/60 hover:bg-[#AEDDBB]"
                      }`}
                    />
                  ))}
                  {/* Player real-time dot & heading */}
                  <div
                    style={{
                      left: `${playerMapPos.xPct}%`,
                      top: `${playerMapPos.yPct}%`,
                      transform: `translate(-50%, -50%) rotate(${playerMapPos.yawDeg}deg)`,
                    }}
                    className="absolute pointer-events-none"
                  >
                    <div className="w-0 h-0 border-l-[5px] border-r-[5px] border-b-[10px] border-l-transparent border-r-transparent border-b-[#AEDDBB]" />
                  </div>
                </div>
              </div>

              {/* Bottom-right On-screen Movement Pad */}
              <div className="absolute bottom-3 right-3 flex flex-col items-center gap-1 bg-[#4A3C36]/80 backdrop-blur-xs p-2 rounded-2xl border border-white/15">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onPointerDown={() => setHold("turnLeft", true)}
                    onPointerUp={() => setHold("turnLeft", false)}
                    onPointerLeave={() => setHold("turnLeft", false)}
                    onPointerCancel={() => setHold("turnLeft", false)}
                    className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer"
                    title="Putar Kiri (Q)"
                  >
                    Q↺
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setHold("forward", true)}
                    onPointerUp={() => setHold("forward", false)}
                    onPointerLeave={() => setHold("forward", false)}
                    onPointerCancel={() => setHold("forward", false)}
                    className="w-8 h-8 rounded-lg bg-[#AEDDBB] text-[#234730] flex items-center justify-center cursor-pointer"
                    aria-label="Maju"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setHold("turnRight", true)}
                    onPointerUp={() => setHold("turnRight", false)}
                    onPointerLeave={() => setHold("turnRight", false)}
                    onPointerCancel={() => setHold("turnRight", false)}
                    className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer"
                    title="Putar Kanan (E)"
                  >
                    E↻
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onPointerDown={() => setHold("left", true)}
                    onPointerUp={() => setHold("left", false)}
                    onPointerLeave={() => setHold("left", false)}
                    onPointerCancel={() => setHold("left", false)}
                    className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Geser Kiri"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setHold("backward", true)}
                    onPointerUp={() => setHold("backward", false)}
                    onPointerLeave={() => setHold("backward", false)}
                    onPointerCancel={() => setHold("backward", false)}
                    className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Mundur"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setHold("right", true)}
                    onPointerUp={() => setHold("right", false)}
                    onPointerLeave={() => setHold("right", false)}
                    onPointerCancel={() => setHold("right", false)}
                    className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Geser Kanan"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => teleportToZone(LIBRARY_ZONES[0])}
                  className="w-full py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#AEDDBB] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Posisi
                </button>
              </div>
            </>
          )}
        </div>

        {/* Right Zone / Exhibit Inspector */}
        <aside className="xl:col-span-4 rounded-3xl bg-white border border-[#D7E6DC] p-5 shadow-xs space-y-4">
          {selectedGallery ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#AEDDBB] text-[#234730] text-[11px] font-bold">
                  Pameran Galeri • {selectedGallery.callNumber}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedGallery(null)}
                  className="p-1 rounded-full border border-[#D7E6DC] text-[#6B5850] cursor-pointer"
                  aria-label="Kembali ke info zona"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#D7E6DC]">
                <GalleryArtwork item={selectedGallery} />
              </div>
              <div className="space-y-1">
                <h2 className="font-display font-bold text-lg text-[#4A3C36]">
                  {selectedGallery.title}
                </h2>
                <p className="text-xs text-[#88766E]">
                  {selectedGallery.creator} • {selectedGallery.yearLabel}
                </p>
                <p className="text-xs text-[#6B5850] leading-relaxed pt-1">
                  {selectedGallery.description}
                </p>
              </div>
              <Link
                href={`/galeri?q=${encodeURIComponent(selectedGallery.callNumber)}`}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition"
              >
                <Images className="w-4 h-4 text-[#AEDDBB]" />
                Buka Bibliografi Lengkap di Galeri
              </Link>
            </div>
          ) : selectedZone ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#AEDDBB] text-[#234730] text-[10px] font-bold uppercase tracking-wider">
                  Lokasi Terpilih
                </span>
                <h2 className="font-display text-xl font-bold text-[#4A3C36]">
                  {selectedZone.label}
                </h2>
                <p className="text-xs text-[#6B5850] leading-relaxed">
                  {selectedZone.description}
                </p>
              </div>

              {selectedZone.id === "lobby" && (
                <div className="rounded-2xl bg-[#EDF6EF] border border-[#84BE96] p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#234730]">
                    Butuh bantuan menemukan buku, arsip bersejarah, atau informasi referensi?
                  </p>
                  <Link
                    href="/tanya-pustakawan"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-bold hover:bg-[#4A3C36] transition"
                  >
                    <MessageCircleQuestion className="w-4 h-4 text-[#AEDDBB]" />
                    Buka Tanya Pustakawan
                  </Link>
                </div>
              )}

              {selectedZone.id === "galeri" && (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#4A3C36]">
                    Karya Terpajang di Dinding ({galleryItems.slice(0, 6).length})
                  </p>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {galleryItems.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedGallery(item)}
                        className="w-full text-left p-2.5 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] hover:bg-[#EDF6EF] transition flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#4A3C36] truncate">
                            {item.title}
                          </p>
                          <p className="text-[10px] text-[#88766E] truncate">
                            {item.callNumber} • {item.yearLabel}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#AEDDBB] text-[#234730] text-[10px] font-bold shrink-0">
                          Lihat
                        </span>
                      </button>
                    ))}
                  </div>
                  <Link
                    href="/galeri"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#6B5850] text-[#F7FBF8] text-xs font-bold"
                  >
                    <Images className="w-4 h-4 text-[#AEDDBB]" />
                    Buka Semua Katalog Galeri
                  </Link>
                </div>
              )}

              {zoneBooksMap[selectedZone.id].length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#4A3C36] flex items-center gap-1.5">
                    {selectedZone.id === "audiobook" ? (
                      <Headphones className="w-3.5 h-3.5 text-[#385742]" />
                    ) : (
                      <BookOpen className="w-3.5 h-3.5 text-[#6B5850]" />
                    )}
                    Koleksi di Zona Ini ({zoneBooksMap[selectedZone.id].length})
                  </p>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {zoneBooksMap[selectedZone.id].map((b) => {
                      const av = getBookAvailability(b.id);
                      return (
                        <Link
                          key={b.id}
                          href={`/buku/${b.id}`}
                          className="block p-3 rounded-xl bg-[#F7FBF8] border border-[#D7E6DC] hover:bg-[#EDF6EF] transition"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#4A3C36] truncate">
                              {b.title}
                            </p>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                av.availableCopies > 0
                                  ? "bg-[#AEDDBB] text-[#234730]"
                                  : "bg-[#FBECE9] text-[#A64438]"
                              }`}
                            >
                              {av.availableCopies > 0
                                ? `${av.availableCopies}/${av.totalCopies}`
                                : `Antre (${av.queueCount})`}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#88766E] truncate mt-0.5">
                            {b.author} • {b.category}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
