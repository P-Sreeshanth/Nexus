'use client';

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial, Float } from '@react-three/drei';
import * as THREE from 'three';
import { useAgentStore } from '@/stores/agent-store';

const PARTICLE_COUNT = 6000;

function ParticleField() {
    const meshRef = useRef<THREE.Points>(null);
    const status = useAgentStore((state) => state.status);
    const isThinking = status === 'processing';

    const [positions, colors] = useMemo(() => {
        const pos = new Float32Array(PARTICLE_COUNT * 3);
        const col = new Float32Array(PARTICLE_COUNT * 3);

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const radius = 12 + Math.random() * 20;

            pos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            pos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            pos[i * 3 + 2] = radius * Math.cos(phi);

            // Base color: dim blue-purple
            col[i * 3] = 0.15 + Math.random() * 0.1;
            col[i * 3 + 1] = 0.15 + Math.random() * 0.1;
            col[i * 3 + 2] = 0.35 + Math.random() * 0.2;
        }
        return [pos, col];
    }, []);

    useFrame((state, delta) => {
        if (!meshRef.current) return;

        const positions = meshRef.current.geometry.attributes.position.array as Float32Array;
        const colors = meshRef.current.geometry.attributes.color.array as Float32Array;

        // Rotation speed based on thinking state
        const rotationSpeed = isThinking ? 0.08 : 0.015;
        meshRef.current.rotation.y += delta * rotationSpeed;
        meshRef.current.rotation.x += delta * rotationSpeed * 0.3;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            const i3 = i * 3;

            if (isThinking) {
                // Converge toward center
                positions[i3] *= 0.997;
                positions[i3 + 1] *= 0.997;
                positions[i3 + 2] *= 0.997;

                // Increase brightness (indigo glow)
                colors[i3] = Math.min(colors[i3] + delta * 0.2, 0.4);
                colors[i3 + 1] = Math.min(colors[i3 + 1] + delta * 0.2, 0.4);
                colors[i3 + 2] = Math.min(colors[i3 + 2] + delta * 0.4, 0.95);
            } else {
                // Slowly expand back
                const currentRadius = Math.sqrt(
                    positions[i3] ** 2 + positions[i3 + 1] ** 2 + positions[i3 + 2] ** 2
                );
                if (currentRadius < 18) {
                    const factor = 1.001;
                    positions[i3] *= factor;
                    positions[i3 + 1] *= factor;
                    positions[i3 + 2] *= factor;
                }

                // Fade back to ambient
                colors[i3] = Math.max(colors[i3] - delta * 0.08, 0.15);
                colors[i3 + 1] = Math.max(colors[i3 + 1] - delta * 0.08, 0.15);
                colors[i3 + 2] = Math.max(colors[i3 + 2] - delta * 0.08, 0.35);
            }
        }

        meshRef.current.geometry.attributes.position.needsUpdate = true;
        meshRef.current.geometry.attributes.color.needsUpdate = true;
    });

    return (
        <Points ref={meshRef} positions={positions} colors={colors} stride={3}>
            <PointMaterial
                transparent
                vertexColors
                size={0.06}
                sizeAttenuation
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </Points>
    );
}

function KnowledgeCore() {
    const meshRef = useRef<THREE.Mesh>(null);
    const status = useAgentStore((state) => state.status);
    const isThinking = status === 'processing';

    useFrame((state) => {
        if (!meshRef.current) return;
        const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.15 + 1;
        meshRef.current.scale.setScalar(isThinking ? pulse * 0.8 : 0.5);
        meshRef.current.rotation.x += 0.005;
        meshRef.current.rotation.y += 0.008;
    });

    return (
        <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.5}>
            <mesh ref={meshRef}>
                <icosahedronGeometry args={[0.6, 1]} />
                <meshStandardMaterial
                    color="#6366f1"
                    emissive="#6366f1"
                    emissiveIntensity={isThinking ? 2.5 : 0.4}
                    transparent
                    opacity={0.7}
                    wireframe
                />
            </mesh>
        </Float>
    );
}

export function KnowledgeCloud() {
    return (
        <div className="fixed inset-0 z-0 pointer-events-none">
            <Canvas
                camera={{ position: [0, 0, 30], fov: 60 }}
                gl={{ antialias: true, alpha: true }}
                style={{ background: 'transparent' }}
            >
                <ambientLight intensity={0.1} />
                <pointLight position={[10, 10, 10]} intensity={0.4} color="#6366f1" />
                <pointLight position={[-10, -10, -10]} intensity={0.2} color="#22d3ee" />

                <ParticleField />
                <KnowledgeCore />

                <fog attach="fog" args={['#050505', 25, 60]} />
            </Canvas>
        </div>
    );
}
