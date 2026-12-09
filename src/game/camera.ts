import * as THREE from 'three';
import type { GameSettings } from '../shared/types';

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _lookPoint = new THREE.Vector3();
const _centerNdc = new THREE.Vector2(0, 0);

export class ThirdPersonCameraController {
  public yaw = 0; // radians; 0 looks toward -Z
  public pitch = 0.22; // positive looks slightly down from behind
  public isPointerLocked = false;
  private isDraggingFallback = false;
  private raycaster = new THREE.Raycaster();
  private domElement: HTMLElement;
  private settings: GameSettings;
  private onPointerLockChange: (locked: boolean) => void;
  private onLeftClickCast: () => void;

  constructor(
    domElement: HTMLElement,
    settings: GameSettings,
    onPointerLockChange: (locked: boolean) => void,
    onLeftClickCast: () => void,
  ) {
    this.domElement = domElement;
    this.settings = settings;
    this.onPointerLockChange = onPointerLockChange;
    this.onLeftClickCast = onLeftClickCast;
    this.bindEvents();
  }

  public updateSettings(settings: GameSettings) {
    this.settings = settings;
  }

  public requestLock() {
    if (document.pointerLockElement !== this.domElement) {
      try {
        const res = this.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore pointer lock rejection in restricted/iframe contexts
      }
    }
  }

  public releaseLock() {
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock?.();
    }
  }

  private handlePointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.domElement;
    this.onPointerLockChange(this.isPointerLocked);
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isPointerLocked && !this.isDraggingFallback) return;
    const sens = 0.0022 * this.settings.mouseSensitivity;
    const ySign = this.settings.invertY ? -1 : 1;
    this.yaw -= e.movementX * sens;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + e.movementY * sens * ySign,
      -0.38,
      1.05,
    );
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (e.target !== this.domElement) return;
    if (e.button === 0) {
      if (this.isPointerLocked) {
        this.onLeftClickCast();
      } else {
        // Attempt pointer lock AND allow fallback drag/cast
        this.requestLock();
        this.onLeftClickCast();
      }
    } else if (e.button === 2) {
      this.isDraggingFallback = true;
    }
  };

  private handleMouseUp = (e: MouseEvent) => {
    if (e.button === 2) {
      this.isDraggingFallback = false;
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (e.target === this.domElement) {
      e.preventDefault();
    }
  };

  private bindEvents() {
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    window.addEventListener('mousemove', this.handleMouseMove);
    this.domElement.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.domElement.addEventListener('contextmenu', this.handleContextMenu);
  }

  public getForwardFlat(out: THREE.Vector3): THREE.Vector3 {
    out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    return out;
  }

  public getRightFlat(out: THREE.Vector3): THREE.Vector3 {
    this.getForwardFlat(_forward);
    out.crossVectors(_forward, _up).normalize();
    return out;
  }

  public update(camera: THREE.PerspectiveCamera, playerPos: THREE.Vector3, dt: number, snap = false) {
    this.getForwardFlat(_forward);
    this.getRightFlat(_right);

    // Over-the-shoulder look target (slightly right of character head/shoulder)
    _camTarget.copy(playerPos).addScaledVector(_right, 0.92);
    _camTarget.y += 1.9;

    const dist = 5.4;
    const horizDist = Math.cos(this.pitch) * dist;
    const vertOffset = Math.sin(this.pitch) * dist;

    _camDesired
      .copy(_camTarget)
      .addScaledVector(_forward, -horizDist);
    _camDesired.y += vertOffset + 0.35;
    _camDesired.y = Math.max(playerPos.y + 0.65, _camDesired.y);

    if (snap) {
      camera.position.copy(_camDesired);
    } else {
      const lambda = 16;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, lambda, dt);
    }

    // Look slightly ahead of shoulder pivot along camera look ray
    _lookPoint.copy(_camTarget).addScaledVector(_forward, 12);
    _lookPoint.y -= Math.sin(this.pitch) * 6;
    camera.lookAt(_lookPoint);
  }

  public computeAimPoint(
    camera: THREE.PerspectiveCamera,
    targets: THREE.Object3D[],
    maxRange: number,
    groundY = 0,
  ): THREE.Vector3 {
    this.raycaster.setFromCamera(_centerNdc, camera);
    this.raycaster.far = maxRange + 8;

    if (targets.length > 0) {
      const hits = this.raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        return hits[0].point.clone();
      }
    }

    // Fallback to active layer ground plane intersection or maxRange along ray
    const dir = this.raycaster.ray.direction;
    if (dir.y < -0.02) {
      const t = (groundY - this.raycaster.ray.origin.y) / dir.y;
      if (t > 1 && t < maxRange + 8) {
        return this.raycaster.ray.origin.clone().addScaledVector(dir, t);
      }
    }
    return this.raycaster.ray.origin.clone().addScaledVector(dir, maxRange);
  }

  public dispose() {
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    window.removeEventListener('mousemove', this.handleMouseMove);
    this.domElement.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.domElement.removeEventListener('contextmenu', this.handleContextMenu);
  }
}
