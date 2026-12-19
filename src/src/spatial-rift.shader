Shader "Custom/Spatial_Rift"
{
    Properties
    {
        [MainTexture] _MainTex ("Sprite Texture", 2D) = "white" {}
        _Show ("Rift", Range(0, 1)) = 0
        _PixelScale ("Resolution", Float) = 64
        _Bleed ("Bleed Margin", Range(0, 0.6)) = 0.25

        [Header(Crack Path)]
        _Tilt ("Crack Tilt", Range(-45, 45)) = 13
        _Origin ("Crack Origin", Range(0, 1)) = 0.56
        _Kinks ("Kink Count", Float) = 7
        _Wander ("Kink Wander", Range(0, 0.4)) = 0.14
        _Micro ("Micro Jag", Range(0, 0.06)) = 0.018
        _Creep ("Crack Creep", Float) = 0.35
        _Reach ("Propagation", Range(0.1, 2)) = 1.5
        _OpenAt ("Opens At", Range(0, 0.8)) = 0.22

        [Header(Halves)]
        _Gap ("Gap Width", Range(0, 0.6)) = 0.3
        _Fit ("Room For Halves", Range(0.5, 1)) = 0.82
        _Taper ("End Taper", Range(0, 1)) = 0.3
        _Stencil ("Keep Original Outline", Range(0, 1)) = 0
        _Slide ("Slide Along Crack", Range(-0.3, 0.3)) = 0.02
        _Twist ("Twist", Range(-25, 25)) = 3.5
        _Pull ("Edge Stretch", Range(0, 0.25)) = 0.025
        _PullReach ("Stretch Reach", Range(0.01, 0.4)) = 0.05
        _Jolt ("Jolt", Range(0, 0.06)) = 0.014
        _JoltAt ("Jolt At", Range(0, 1)) = 0.26

        [Header(Torn Edge)]
        _Decay ("Decay Band", Range(0, 0.3)) = 0.045
        _Crumble ("Crumble", Range(0, 1)) = 0.6
        _Grain ("Crumble Grain", Float) = 30
        _Derez ("Block Breakdown", Range(0, 1)) = 0.45
        _Rim ("Rim Light", Range(0, 1)) = 0.4
        _Scorch ("Edge Scorch", Range(0, 1)) = 0.3

        [Header(Void)]
        _RiftDeep ("Void Deep", Color) = (0.004, 0.008, 0.055, 1)
        _RiftGlow ("Void Glow", Color) = (0, 0.09, 0.88, 1)
        _RiftEdge ("Edge Light", Color) = (0.5, 0.72, 1, 1)
        _VoidScale ("Void Scale", Float) = 7
        _VoidSpeed ("Void Speed", Float) = 0.4
        _Depth ("Parallax Depth", Range(0, 1)) = 0.65
        _Motes ("Motes", Range(0, 1)) = 0.3

        [Header(Threads)]
        _Threads ("Thread Count", Float) = 10
        _ThreadSag ("Thread Sag", Range(0, 0.08)) = 0.022
        _ThreadBreak ("Thread Break", Range(0.05, 1)) = 0.4
        _ThreadLight ("Thread Light", Range(0, 1)) = 0.75

        [Header(Cut Wall)]
        _Wall ("Wall Thickness", Range(0, 0.2)) = 0.055
        _WallDark ("Wall Shading", Range(0, 1)) = 0.62

        [Header(Branch Cracks)]
        _Branches ("Branch Count", Float) = 3
        _BranchLen ("Branch Length", Range(0, 0.6)) = 0.26
        _BranchAngle ("Branch Angle", Range(10, 80)) = 52
        _BranchAt ("Branches Start At", Range(0, 0.9)) = 0.34

        [Header(Debris)]
        _Debris ("Debris", Range(0, 1)) = 0.32
        _DebrisGrid ("Debris Grid", Float) = 13
        _DebrisSpeed ("Debris Speed", Float) = 0.5

        [Header(Look)]
        _Steps ("Shading Steps", Float) = 9
        _Dither ("Dither", Range(0, 1)) = 0
    }

    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" "IgnoreProjector"="True" "CanUseSpriteAtlas"="True" }
        Blend SrcAlpha OneMinusSrcAlpha
        Cull Off ZWrite Off

        Pass
        {
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; float4 color : COLOR; };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; float4 color : COLOR; };

            TEXTURE2D(_MainTex);
            SAMPLER(sampler_MainTex);
            float4 _MainTex_TexelSize;

            float _Show, _PixelScale;
            float _Tilt, _Origin, _Kinks, _Wander, _Micro, _Creep, _Reach, _OpenAt;
            float _Gap, _Fit, _Taper, _Stencil, _Slide, _Twist, _Pull, _PullReach, _Jolt, _JoltAt;
            float _Decay, _Crumble, _Grain, _Derez, _Rim, _Scorch;
            float4 _RiftDeep, _RiftGlow, _RiftEdge;
            float _VoidScale, _VoidSpeed, _Depth, _Motes;
            float _Threads, _ThreadSag, _ThreadBreak, _ThreadLight;
            float _Wall, _WallDark;
            float _Branches, _BranchLen, _BranchAngle, _BranchAt;
            float _Debris, _DebrisGrid, _DebrisSpeed;
            float _Steps, _Dither;

            static float2 gRes, gDir, gNrm, gPivot, gPix;
            static float gT, gShow, gOpen, gReach, gSteps, gDither, gFit;

            static const float bayer4[16] =
            {
                 0.0,  8.0,  2.0, 10.0,
                12.0,  4.0, 14.0,  6.0,
                 3.0, 11.0,  1.0,  9.0,
                15.0,  7.0, 13.0,  5.0
            };

            float Bayer(float2 pix)
            {
                uint2 p = (uint2)fmod(abs(pix), 4.0);
                return (bayer4[p.x + p.y * 4] + 0.5) / 16.0;
            }

            float Hash(float2 p) { return frac(sin(dot(p, float2(12.9898, 78.233))) * 43758.5453); }

            float Noise(float2 p)
            {
                float2 i = floor(p);
                float2 f = frac(p);
                f = f * f * (3.0 - 2.0 * f);
                return lerp(lerp(Hash(i), Hash(i + float2(1, 0)), f.x),
                            lerp(Hash(i + float2(0, 1)), Hash(i + float2(1, 1)), f.x), f.y);
            }

            float Fbm(float2 p)
            {
                float v = 0.0;
                float a = 0.5;
                [unroll]
                for (int i = 0; i < 3; i++)
                {
                    v += a * Noise(p);
                    p *= 2.07;
                    a *= 0.5;
                }
                return v;
            }

            float2 Rot(float2 p, float a)
            {
                float c = cos(a);
                float s = sin(a);
                return float2(p.x * c - p.y * s, p.x * s + p.y * c);
            }

            float2 PixelRes()
            {
                float aspect = _MainTex_TexelSize.w / max(_MainTex_TexelSize.z, 1.0);
                return max(floor(float2(_PixelScale, _PixelScale * aspect) + 0.5), 1.0);
            }

            float2 Snap(float2 uv) { return (floor(uv * gRes) + 0.5) / gRes; }

            float Quant(float v)
            {
                float d = (Bayer(gPix) - 0.5) * gDither;
                return saturate((floor(saturate(v) * gSteps + d) + 0.5) / gSteps);
            }

            float KinkAt(float i)
            {
                float h = Hash(float2(i, 3.1)) - 0.5;
                float sway = sin(gT * _Creep * (0.6 + Hash(float2(i, 8.4))) + i * 2.3) * 0.22;
                return (h + sway) * _Wander;
            }

            float CrackPath(float a)
            {
                float k = max(floor(_Kinks + 0.5), 2.0);
                float s = a * k;
                float i = floor(s);
                float f = frac(s);
                f = f * f * (3.0 - 2.0 * f) * 0.35 + f * 0.65;
                float path = lerp(KinkAt(i), KinkAt(i + 1.0), f);

                float m = a * k * 4.0;
                float mi = floor(m);
                float mf = frac(m);
                path += lerp(Hash(float2(mi, 7.7)) - 0.5, Hash(float2(mi + 1.0, 7.7)) - 0.5, mf) * _Micro * 2.0;
                return path;
            }

            float LensWidth(float a)
            {
                float d = abs(a - _Origin);
                float reached = smoothstep(gReach, gReach * 0.75, d);
                float lens = sqrt(saturate(1.0 - pow(saturate(d / max(gReach, 0.001)), 2.6)));
                return _Gap * gOpen * lerp(1.0, lens, _Taper) * reached;
            }

            float2 UVat(float a, float acr)
            {
                return 0.5 + gDir * (a - 0.5) + gNrm * acr;
            }

            float2 SrcOf(float2 screenUV)
            {
                return 0.5 + (screenUV - 0.5) / max(gFit, 0.05);
            }

            float BranchCracks(float sd, float a)
            {
                float count = max(floor(_Branches + 0.5), 0.0);
                float2 P2 = float2(sd, a) * gRes;
                float hit = 0.0;

                [loop]
                for (int b = 0; b < 4; b++)
                {
                    if (b >= count) break;

                    float h1 = Hash(float2(b, 1.9));
                    float h2 = Hash(float2(b, 5.7));
                    float h3 = Hash(float2(b, 11.3));

                    float root = _Origin + (h1 - 0.5) * 1.4 * gReach;
                    float born = _BranchAt + h2 * 0.3;
                    float grew = smoothstep(born, min(born + 0.35, 1.0), gShow);

                    float dirSign = h3 > 0.5 ? 1.0 : -1.0;
                    float ang = radians(_BranchAngle) * (0.65 + 0.7 * h2) * dirSign;
                    float len = _BranchLen * gRes.y * (0.5 + h1) * grew;

                    float2 root2 = float2(0.0, root) * gRes;
                    float2 dirV = float2(sin(ang), cos(ang) * (h1 > 0.5 ? 1.0 : -1.0)) * len;

                    float2 rel = P2 - root2;
                    float k = saturate(dot(rel, dirV) / max(dot(dirV, dirV), 0.0001));
                    float wobble = (Noise(float2(k * 7.0, b * 3.3)) - 0.5) * 2.2;
                    float dist = length(rel - dirV * k) - wobble;

                    float thick = lerp(1.1, 0.15, k) * (0.7 + 0.6 * h2);
                    float alive = step(abs(root - _Origin), gReach) * step(0.02, grew);
                    float glow = saturate((thick * 2.6 - dist) / max(thick * 2.0, 0.5));
                    hit = max(hit, max(step(dist, thick), glow * 0.7) * step(k, 0.999) * alive);
                }
                return hit;
            }

            float3 VoidColour(float t, float a, float depth, float2 puv)
            {
                float lum = 0.0;
                [unroll]
                for (int i = 0; i < 3; i++)
                {
                    float sc = _VoidScale * (1.0 + i * 1.8);
                    float par = t * (0.35 + i * 0.55) * _Depth;
                    float2 vUV = float2(t * 2.2 + par + i * 4.7,
                                        a * sc - gT * _VoidSpeed * (0.5 + i * 0.65));
                    lum = max(lum, Fbm(vUV) * (0.85 - i * 0.16));
                }

                lum = smoothstep(0.34, 0.86, lum);
                lum *= lerp(0.22, 1.0, 1.0 - depth);
                lum += pow(saturate(1.0 - depth), 3.0) * 0.2;

                float mote = step(0.972, Hash(float2(floor(puv.x * gRes.x),
                                                    floor(puv.y * gRes.y + gT * 9.0))));
                lum = max(lum, mote * _Motes * (0.55 + 0.45 * depth));

                float3 c = lerp(_RiftDeep.rgb, _RiftGlow.rgb, Quant(lum));
                return lerp(c, _RiftEdge.rgb, pow(saturate(1.0 - depth), 6.0) * 0.35);
            }

            float Threads(float t, float a, float halfW)
            {
                float count = max(floor(_Threads + 0.5), 1.0);
                float lit = 0.0;

                [unroll]
                for (int j = 0; j < 2; j++)
                {
                    float idx = floor(a * count) + j;
                    float h1 = Hash(float2(idx, 2.9));
                    float h2 = Hash(float2(idx, 6.1));
                    float h3 = Hash(float2(idx, 9.7));

                    float anchor = (idx + 0.15 + 0.7 * h1) / count;
                    float sag = _ThreadSag * (1.0 - t * t) * (0.4 + 1.2 * h2);
                    float dy = abs(a - (anchor + sag));
                    float thick = (0.5 + 0.9 * h3) / gRes.y;

                    float breakAt = _ThreadBreak * _Gap * (0.35 + 1.3 * h2);
                    float snap = saturate((halfW * 2.0 - breakAt) / max(breakAt * 0.45, 0.001));
                    float alive = step(dy, thick) * step(snap, abs(t)) * step(snap, 0.999);
                    lit = max(lit, alive * (0.55 + 0.45 * h3));
                }
                return lit;
            }

            float _Bleed;

            // Квад спрайта тесен: всё, что эффект выбрасывает наружу, режется
            // его прямоугольником. Раздуваем меш от центра и ровно так же
            // раздуваем UV, поэтому внутри картинка стоит один в один, а
            // вокруг появляется поле, куда эффекту есть куда вылететь.
            float2 BleedUV(float2 uv) { return (uv - 0.5) * (1.0 + 2.0 * _Bleed) + 0.5; }
            float3 BleedPos(float3 p) { return float3(p.xy * (1.0 + 2.0 * _Bleed), p.z); }

            Varyings vert(Attributes IN)
            {
                Varyings OUT;
                OUT.positionCS = TransformObjectToHClip(BleedPos(IN.positionOS.xyz));
                OUT.uv = BleedUV(IN.uv);
                OUT.color = IN.color;
                return OUT;
            }

            half4 frag(Varyings IN) : SV_Target
            {
                half4 plain = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, IN.uv) * IN.color;
                if (_Show <= 0.001)
                {
                    clip(plain.a - 0.004);
                    return plain;
                }

                gT = _Time.y;
                gShow = saturate(_Show);
                gRes = PixelRes();
                gSteps = max(floor(_Steps + 0.5), 2.0);
                gDither = _Dither;

                float ease = gShow * gShow * (3.0 - 2.0 * gShow);
                gOpen = smoothstep(_OpenAt, 1.0, gShow);
                gOpen = gOpen * gOpen * (3.0 - 2.0 * gOpen);
                gReach = _Reach * smoothstep(0.0, _OpenAt + 0.12, gShow);

                float ang = radians(_Tilt);
                gDir = float2(-sin(ang), cos(ang));
                gNrm = float2(gDir.y, -gDir.x);
                gPivot = 0.5 + gDir * (_Origin - 0.5);

                float2 puv = Snap(IN.uv);
                gPix = floor(IN.uv * gRes);
                float along = dot(puv - 0.5, gDir) + 0.5;
                float across = dot(puv - 0.5, gNrm);

                float path = CrackPath(along);
                float sd = across - path;
                float side = sd >= 0.0 ? 1.0 : -1.0;
                float halfW = LensWidth(along) * 0.5;
                float outside = abs(sd) - halfW;

                float jolt = _Jolt * exp(-pow((gShow - _JoltAt) * 8.0, 2.0));
                float2 shake = float2(sin(gT * 61.0), cos(gT * 43.0)) * jolt;

                gFit = lerp(1.0, max(_Fit, 0.05), gOpen);
                float2 q = SrcOf(IN.uv) - gPivot;
                q = Rot(q, -side * radians(_Twist) * gOpen);
                q -= gNrm * (side * halfW);
                q -= gDir * (side * _Slide * gOpen);
                q += gNrm * (side * _Pull * gOpen * exp(-max(outside, 0.0) / max(_PullReach, 0.001)));
                float2 srcUV = q + gPivot + shake;

                float band = saturate(1.0 - max(outside, 0.0) / max(_Decay, 0.001)) * gOpen;
                float blocks = 1.0 + floor(band * _Derez * 3.0);
                srcUV = (floor(srcUV * gRes / blocks) + 0.5) * blocks / gRes;

                half4 sprite = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, saturate(srcUV)) * IN.color;
                float inQuad = step(0.0, srcUV.x) * step(srcUV.x, 1.0)
                             * step(0.0, srcUV.y) * step(srcUV.y, 1.0);

                float grit = Fbm(puv * _Grain + float2(gT * 0.4, -gT * 0.6));
                float eaten = step(grit, band * band * _Crumble);
                float spriteA = sprite.a * inQuad * step(halfW, abs(sd)) * (1.0 - eaten);

                float rimPx = saturate(1.0 - max(outside, 0.0) * gRes.x * 0.6) * gOpen;
                float3 spriteRGB = lerp(sprite.rgb, sprite.rgb * 0.55, Quant(band) * _Scorch);
                spriteRGB = lerp(spriteRGB, _RiftEdge.rgb, Quant(rimPx) * _Rim);

                float hair = step(abs(sd), 0.7 / gRes.x) * step(abs(along - _Origin), gReach)
                           * (1.0 - smoothstep(0.0, 0.2, gOpen)) * ease;
                float branch = BranchCracks(sd, along);
                spriteRGB = lerp(spriteRGB, _RiftEdge.rgb, saturate(branch * 1.3 - 0.2) * 0.3 * _Rim);
                spriteRGB = lerp(spriteRGB, _RiftDeep.rgb, max(hair, step(0.82, branch)));

                float t = sd / max(halfW, 0.0001);
                float depth = saturate(1.0 - abs(t));
                float3 voidRGB = VoidColour(t, along, depth, puv);

                float wallPx = max(_Wall * gRes.x, 0.5);
                float wallIn = saturate(1.0 - (halfW - abs(sd)) * gRes.x / wallPx);
                float2 nearFace = SrcOf(UVat(along, path + side * 1.5 / gRes.x));
                float2 farFace = SrcOf(UVat(along, path - side * 1.5 / gRes.x));
                half4 wallCol = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, saturate(nearFace)) * IN.color;
                float farA = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, saturate(farFace)).a;
                float wallOn = wallIn * step(0.35, wallCol.a);
                voidRGB = lerp(voidRGB, wallCol.rgb * lerp(1.0 - _WallDark, 1.0 - _WallDark * 0.45, wallIn),
                               Quant(wallOn));

                float thread = Threads(t, along, halfW);
                voidRGB = lerp(voidRGB, _RiftEdge.rgb, thread * _ThreadLight);

                float2 cell = float2(t * 3.0, along * _DebrisGrid - gT * _DebrisSpeed);
                float2 cellId = floor(cell);
                float2 cellF = frac(cell) - 0.5;
                float dh = Hash(cellId + 0.5);
                float dSize = 0.16 + 0.2 * Hash(cellId + 4.3);
                float chunk = step(1.0 - _Debris * 0.4, dh)
                            * step(max(abs(cellF.x), abs(cellF.y)), dSize);

                float alongOfChunk = (cellId.y + 0.5 + gT * _DebrisSpeed) / max(_DebrisGrid, 1.0);
                float2 grabUV = SrcOf(UVat(alongOfChunk, CrackPath(alongOfChunk) + side * 0.015));
                half4 chunkCol = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, saturate(grabUV)) * IN.color;
                float chunkOn = chunk * step(0.35, chunkCol.a) * gOpen;
                voidRGB = lerp(voidRGB, chunkCol.rgb * lerp(1.0, 0.45, depth), chunkOn);

                float baseA = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, IN.uv).a * IN.color.a;
                float torn = step(0.35, max(wallCol.a, farA * IN.color.a));
                float voidA = step(abs(sd), halfW) * torn;

                float3 finalRGB = lerp(spriteRGB, voidRGB, voidA);
                float alpha = max(spriteA, voidA) * lerp(1.0, baseA, _Stencil);

                clip(alpha - 0.004);
                return half4(saturate(finalRGB), alpha);
            }
            ENDHLSL
        }
    }
}
