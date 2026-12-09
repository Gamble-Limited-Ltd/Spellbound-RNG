import * as THREE from 'three';

export interface ProjectileInstance {
  active: boolean;
  isEnemy: boolean;
  isBoomerang: boolean;
  boomerangReturning: boolean;
  bouncesRemaining: number;
  hitIds: Set<string>;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  speed: number;
  life: number;
  maxLife: number;
  damage: number;
  aoeRadius: number;
  color: number;
  statusType?: 'burn' | 'slow' | 'stun' | 'knockback';
  statusDuration?: number;
  statusMagnitude?: number;
  mesh: THREE.Mesh;
}

interface RingEffect {
  active: boolean;
  life: number;
  maxLife: number;
  maxRadius: number;
  inward: boolean;
  mesh: THREE.Mesh;
}

interface BeamEffect {
  active: boolean;
  life: number;
  maxLife: number;
  line: THREE.Line;
}

interface Particle {
  active: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

interface FloatingText {
  active: boolean;
  life: number;
  maxLife: number;
  velocityY: number;
  baseScaleX: number;
  baseScaleY: number;
  popScale: number;
  sprite: THREE.Sprite;
}

const _tmpColor = new THREE.Color();

export class VfxSystem {
  public projectiles: ProjectileInstance[] = [];
  private rings: RingEffect[] = [];
  private beams: BeamEffect[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private scene: THREE.Scene;

  private sharedProjGeo = new THREE.OctahedronGeometry(0.28, 0);
  private sharedRingGeo = new THREE.RingGeometry(0.65, 1.0, 24);
  private sharedParticleGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Pre-allocate projectile pool
    for (let i = 0; i < 96; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(this.sharedProjGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        isEnemy: false,
        isBoomerang: false,
        boomerangReturning: false,
        bouncesRemaining: 0,
        hitIds: new Set<string>(),
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        speed: 30,
        life: 0,
        maxLife: 1,
        damage: 0,
        aoeRadius: 0,
        color: 0x38bdf8,
        mesh,
      });
    }

    // Pre-allocate AoE ring pool
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sharedRingGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({ active: false, life: 0, maxLife: 0.45, maxRadius: 4, inward: false, mesh });
    }

    // Pre-allocate beam pool (for chain lightning & meteors)
    for (let i = 0; i < 24; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const mat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 1 });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      this.scene.add(line);
      this.beams.push({ active: false, life: 0, maxLife: 0.25, line });
    }

    // Pre-allocate particle pool
    for (let i = 0; i < 140; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const mesh = new THREE.Mesh(this.sharedParticleGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        active: false,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        mesh,
      });
    }

    // Pre-allocate floating text sprites
    for (let i = 0; i < 40; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = 192;
      canvas.height = 64;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(2.1, 0.7, 1);
      sprite.visible = false;
      sprite.renderOrder = 20;
      this.scene.add(sprite);
      this.floatingTexts.push({
        active: false,
        life: 0,
        maxLife: 0.85,
        velocityY: 1.8,
        baseScaleX: 2.0,
        baseScaleY: 0.68,
        popScale: 1,
        sprite,
      });
    }
  }

  public spawnProjectile(opts: {
    origin: THREE.Vector3;
    direction: THREE.Vector3;
    speed: number;
    range: number;
    damage: number;
    aoeRadius: number;
    colorHex: string;
    isEnemy: boolean;
    scale?: number;
    bounces?: number;
    isBoomerang?: boolean;
    statusEffect?: { type: 'burn' | 'slow' | 'stun' | 'knockback'; duration: number; magnitude: number };
  }) {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;

    _tmpColor.set(opts.colorHex);
    const mat = slot.mesh.material as THREE.MeshStandardMaterial;
    mat.color.copy(_tmpColor);
    mat.emissive.copy(_tmpColor);

    slot.active = true;
    slot.isEnemy = opts.isEnemy;
    slot.isBoomerang = Boolean(opts.isBoomerang);
    slot.boomerangReturning = false;
    slot.bouncesRemaining = opts.bounces ?? 0;
    slot.hitIds.clear();
    slot.position.copy(opts.origin);
    slot.speed = opts.speed;
    slot.velocity.copy(opts.direction).normalize().multiplyScalar(opts.speed);
    const baseLife = Math.max(0.25, opts.range / opts.speed);
    slot.maxLife = opts.isBoomerang ? baseLife * 2.1 : baseLife;
    slot.life = slot.maxLife;
    slot.damage = opts.damage;
    slot.aoeRadius = opts.aoeRadius;
    slot.color = _tmpColor.getHex();
    slot.statusType = opts.statusEffect?.type;
    slot.statusDuration = opts.statusEffect?.duration;
    slot.statusMagnitude = opts.statusEffect?.magnitude;

    const s = opts.scale ?? 1.0;
    if (opts.isBoomerang) {
      slot.mesh.scale.set(s * 1.9, s * 0.45, s * 1.9);
    } else {
      slot.mesh.scale.setScalar(s);
    }
    slot.mesh.position.copy(slot.position);
    slot.mesh.visible = true;
  }

  public spawnRing(
    pos: THREE.Vector3,
    maxRadius: number,
    colorHex: string,
    duration = 0.45,
    inward = false,
  ) {
    const slot = this.rings.find((r) => !r.active);
    if (!slot) return;
    _tmpColor.set(colorHex);
    (slot.mesh.material as THREE.MeshBasicMaterial).color.copy(_tmpColor);
    (slot.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
    slot.active = true;
    slot.life = duration;
    slot.maxLife = duration;
    slot.maxRadius = maxRadius;
    slot.inward = inward;
    slot.mesh.position.set(pos.x, pos.y + 0.14, pos.z);
    slot.mesh.scale.setScalar(inward ? maxRadius : 0.2);
    slot.mesh.visible = true;
  }

  public spawnBeam(from: THREE.Vector3, to: THREE.Vector3, colorHex: string) {
    const slot = this.beams.find((b) => !b.active);
    if (!slot) return;
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    mid.y += 0.65 + (Math.random() - 0.5) * 0.6;
    mid.x += (Math.random() - 0.5) * 0.7;

    const posAttr = slot.line.geometry.getAttribute('position') as THREE.BufferAttribute;
    posAttr.setXYZ(0, from.x, from.y, from.z);
    posAttr.setXYZ(1, mid.x, mid.y, mid.z);
    posAttr.setXYZ(2, to.x, to.y, to.z);
    posAttr.needsUpdate = true;

    _tmpColor.set(colorHex);
    (slot.line.material as THREE.LineBasicMaterial).color.copy(_tmpColor);
    (slot.line.material as THREE.LineBasicMaterial).opacity = 1;
    slot.active = true;
    slot.life = 0.25;
    slot.maxLife = 0.25;
    slot.line.visible = true;
  }

  public spawnBurst(pos: THREE.Vector3, colorHex: string, count = 12, speed = 7) {
    _tmpColor.set(colorHex);
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.life = 0.35 + Math.random() * 0.25;
      p.maxLife = p.life;
      p.position.copy(pos);
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      p.velocity.set(Math.cos(angle) * spd, 2.5 + Math.random() * 4.5, Math.sin(angle) * spd);
      (p.mesh.material as THREE.MeshBasicMaterial).color.copy(_tmpColor);
      p.mesh.position.copy(pos);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public spawnCastFlare(pos: THREE.Vector3, colorHex: string, groundY = 0) {
    this.spawnBurst(pos, colorHex, 9, 5.8);
    this.spawnRing(new THREE.Vector3(pos.x, groundY, pos.z), 1.8, colorHex, 0.28, false);
  }

  public spawnFloatingText(pos: THREE.Vector3, text: string, color = '#ffffff', isLarge = false) {
    const slot = this.floatingTexts.find((f) => !f.active);
    if (!slot) return;

    const mat = slot.sprite.material as THREE.SpriteMaterial;
    const tex = mat.map as THREE.CanvasTexture;
    const canvas = tex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const isCrit = isLarge && text.includes('!');
    const fontSize = isCrit ? 48 : isLarge ? 36 : 26;
    ctx.font = `800 ${fontSize}px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = isCrit ? 8 : isLarge ? 6 : 4;
    ctx.strokeStyle = isCrit ? 'rgba(66, 20, 6, 0.96)' : 'rgba(9, 11, 28, 0.92)';
    ctx.strokeText(text, canvas.width / 2, canvas.height / 2);

    if (isCrit) {
      const grad = ctx.createLinearGradient(0, 12, 0, canvas.height - 12);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#F2C653');
      grad.addColorStop(1, '#f97316');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = color;
    }
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    tex.needsUpdate = true;

    mat.opacity = 1;
    slot.active = true;
    slot.maxLife = isCrit ? 0.95 : isLarge ? 1.15 : 0.72;
    slot.life = slot.maxLife;
    slot.velocityY = isCrit ? 2.25 : isLarge ? 1.7 : 1.55;
    slot.baseScaleX = isCrit ? 2.75 : isLarge ? 2.45 : 1.55;
    slot.baseScaleY = isCrit ? 0.92 : isLarge ? 0.82 : 0.52;
    slot.popScale = isCrit ? 1.48 : isLarge ? 1.2 : 1.04;

    slot.sprite.position.set(
      pos.x + (Math.random() - 0.5) * 0.45,
      pos.y + (isLarge ? 2.15 : 1.75),
      pos.z + (Math.random() - 0.5) * 0.45,
    );
    slot.sprite.scale.set(slot.baseScaleX * slot.popScale, slot.baseScaleY * slot.popScale, 1);
    slot.sprite.visible = true;
  }

  public update(dt: number) {
    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      const radius = r.inward
        ? Math.max(0.25, r.maxRadius * (1 - t))
        : 0.3 + t * r.maxRadius;
      r.mesh.scale.setScalar(radius);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
    }

    for (const b of this.beams) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.line.visible = false;
        continue;
      }
      (b.line.material as THREE.LineBasicMaterial).opacity = b.life / b.maxLife;
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.velocity.y -= 14 * dt;
      p.position.addScaledVector(p.velocity, dt);
      p.mesh.position.copy(p.position);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      p.mesh.scale.setScalar(Math.max(0.05, p.life / p.maxLife));
    }

    for (const f of this.floatingTexts) {
      if (!f.active) continue;
      f.life -= dt;
      if (f.life <= 0) {
        f.active = false;
        f.sprite.visible = false;
        continue;
      }
      f.sprite.position.y += f.velocityY * dt;
      f.popScale = THREE.MathUtils.damp(f.popScale, 1.0, 14, dt);
      f.sprite.scale.set(f.baseScaleX * f.popScale, f.baseScaleY * f.popScale, 1);
      (f.sprite.material as THREE.SpriteMaterial).opacity = Math.min(1, (f.life / f.maxLife) * 1.45);
    }
  }

  public clearAllActive() {
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const r of this.rings) {
      r.active = false;
      r.mesh.visible = false;
    }
    for (const b of this.beams) {
      b.active = false;
      b.line.visible = false;
    }
    for (const pt of this.particles) {
      pt.active = false;
      pt.mesh.visible = false;
    }
    for (const ft of this.floatingTexts) {
      ft.active = false;
      ft.sprite.visible = false;
    }
  }

  public dispose() {
    this.sharedProjGeo.dispose();
    this.sharedRingGeo.dispose();
    this.sharedParticleGeo.dispose();
    for (const p of this.projectiles) (p.mesh.material as THREE.Material).dispose();
    for (const r of this.rings) (r.mesh.material as THREE.Material).dispose();
    for (const b of this.beams) {
      b.line.geometry.dispose();
      (b.line.material as THREE.Material).dispose();
    }
    for (const pt of this.particles) (pt.mesh.material as THREE.Material).dispose();
    for (const ft of this.floatingTexts) {
      const mat = ft.sprite.material as THREE.SpriteMaterial;
      mat.map?.dispose();
      mat.dispose();
    }
  }
}
