// Общее ядро всех шейдеров активаторов.
//
// Зачем оно есть. Активаторов 26, и раньше каждый носил свою копию хеша, свою
// сетку пикселей и свой дизеринг. Копии разъезжались: у одного сетка считалась
// от _PixelScale, у другого от текселей, у третьего вообще от экрана - и на
// одном и том же объекте два активатора давали пиксели разного размера. Теперь
// сетка одна на всех и живёт здесь.
//
// ГЛАВНОЕ ПРАВИЛО. Вся работа идёт в КЛЕТОЧНОМ пространстве: uv * grid. Там
// клетка равна единице и она КВАДРАТНАЯ (grid уже поправлен на пропорции
// текстуры). Поэтому круг в клеточном пространстве выходит кругом, смещение на
// целое число - смещением ровно на пиксель, а любое расстояние меряется в
// пикселях, а не в долях UV. Считай в клетках, в UV возвращайся только чтобы
// сэмплировать.
//
// ПОПИКСЕЛЬНОСТЬ держится на трёх вещах и ломается, если пропустить хоть одну:
//   1. ActSnap - любое чтение _MainTex идёт по центру клетки, а не по сырому uv;
//   2. ActQuantOffset - любое смещение выборки округляется до целых клеток,
//      иначе край поедет полупикселем и появится мыло;
//   3. ActQuant/ActBayer - любой градиент режется на ступени и размывается
//      упорядоченным дизерингом, а не сглаживается. Блума в проекте нет, всё
//      выше единицы схлопывается в белое пятно - см. остальные шейдеры.
//
// ВРЕМЯ берём через ActTime. Это max(_UnscaledShaderTime, _Time.y): в игре
// объект висит на лучах, и при паузе или плашке обучения Time.timeScale уходит
// в ноль вместе с _Time - эффект замирал бы мёртвой картинкой. В сцене-песочнице
// X глобали нет, там max отдаёт обычное _Time.y и всё работает как раньше.
//
// _Show 0 значит "не трогай спрайт". Каждый шейдер обязан вернуть исходный
// пиксель, пока _Show не сдвинулся с нуля - активатор без накрутки не должен
// быть виден вообще.

#ifndef SILENT_PHASE_ACTIVATOR_CORE_INCLUDED
#define SILENT_PHASE_ACTIVATOR_CORE_INCLUDED

#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

TEXTURE2D(_MainTex);
SAMPLER(sampler_MainTex);
float4 _MainTex_TexelSize;

float _PixelScale;
float _Show;
float _UnscaledShaderTime;

struct ActAttributes
{
    float4 positionOS : POSITION;
    float2 uv         : TEXCOORD0;
    float4 color      : COLOR;
};

struct ActVaryings
{
    float4 positionCS : SV_POSITION;
    float2 uv         : TEXCOORD0;
    float4 color      : COLOR;
};

            float _Bleed;

            // Квад спрайта тесен: всё, что эффект выбрасывает наружу, режется
            // его прямоугольником. Раздуваем меш от центра и ровно так же
            // раздуваем UV, поэтому внутри картинка стоит один в один, а
            // вокруг появляется поле, куда эффекту есть куда вылететь.
            float2 BleedUV(float2 uv) { return (uv - 0.5) * (1.0 + 2.0 * _Bleed) + 0.5; }
            float3 BleedPos(float3 p) { return float3(p.xy * (1.0 + 2.0 * _Bleed), p.z); }

ActVaryings ActVert(ActAttributes IN)
{
    ActVaryings OUT;
    OUT.positionCS = TransformObjectToHClip(BleedPos(IN.positionOS.xyz));
    OUT.uv = BleedUV(IN.uv);
    OUT.color = IN.color;
    return OUT;
}

float ActTime()
{
    return max(_UnscaledShaderTime, _Time.y);
}

float2 ActGrid()
{
    float aspect = _MainTex_TexelSize.w / max(_MainTex_TexelSize.z, 1.0);
    return max(floor(float2(_PixelScale, _PixelScale * aspect) + 0.5), 1.0);
}

float2 ActSnap(float2 uv, float2 grid)
{
    return (floor(uv * grid) + 0.5) / grid;
}

float2 ActCell(float2 uv, float2 grid)
{
    return floor(uv * grid);
}

float2 ActQuantOffset(float2 offsetUV, float2 grid)
{
    return round(offsetUV * grid) / grid;
}

float2 ActFromCells(float2 cells, float2 grid)
{
    return (cells + 0.5) / grid;
}

float ActHash11(float n)
{
    return frac(sin(n * 127.1) * 43758.5453123);
}

float ActHash21(float2 p)
{
    return frac(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

float2 ActHash22(float2 p)
{
    float2 q = float2(dot(p, float2(127.1, 311.7)), dot(p, float2(269.5, 183.3)));
    return frac(sin(q) * 43758.5453123);
}

float ActValue(float2 p)
{
    float2 i = floor(p);
    float2 f = frac(p);
    f = f * f * (3.0 - 2.0 * f);

    float a = ActHash21(i);
    float b = ActHash21(i + float2(1.0, 0.0));
    float c = ActHash21(i + float2(0.0, 1.0));
    float d = ActHash21(i + float2(1.0, 1.0));

    return lerp(lerp(a, b, f.x), lerp(c, d, f.x), f.y);
}

float ActFbm2(float2 p)
{
    return ActValue(p) * 0.6667 + ActValue(p * 2.03 + 17.3) * 0.3333;
}

float ActFbm3(float2 p)
{
    float s = ActValue(p) * 0.5714;
    p = p * 2.03 + 17.3;  s += ActValue(p) * 0.2857;
    p = p * 2.03 + 17.3;  s += ActValue(p) * 0.1429;
    return s;
}

float ActFbm4(float2 p)
{
    float s = ActValue(p) * 0.5333;
    p = p * 2.03 + 17.3;  s += ActValue(p) * 0.2667;
    p = p * 2.03 + 17.3;  s += ActValue(p) * 0.1333;
    p = p * 2.03 + 17.3;  s += ActValue(p) * 0.0667;
    return s;
}

float ActRidge3(float2 p)
{
    float s = abs(ActValue(p) * 2.0 - 1.0) * 0.5714;
    p = p * 2.03 + 17.3;  s += abs(ActValue(p) * 2.0 - 1.0) * 0.2857;
    p = p * 2.03 + 17.3;  s += abs(ActValue(p) * 2.0 - 1.0) * 0.1429;
    return 1.0 - s;
}

float ActBayer4(float2 cell)
{
    uint2 p = (uint2)fmod(abs(cell), 4.0);
    uint xc = p.x ^ p.y;
    uint v = 0u;
    v = (v << 1u) | ((p.y >> 1u) & 1u);
    v = (v << 1u) | ((xc  >> 1u) & 1u);
    v = (v << 1u) | (p.y & 1u);
    v = (v << 1u) | (xc  & 1u);
    return (float(v) + 0.5) * 0.0625;
}

float ActBayer8(float2 cell)
{
    uint2 p = (uint2)fmod(abs(cell), 8.0);
    uint xc = p.x ^ p.y;
    uint v = 0u;
    v = (v << 1u) | ((p.y >> 2u) & 1u);
    v = (v << 1u) | ((xc  >> 2u) & 1u);
    v = (v << 1u) | ((p.y >> 1u) & 1u);
    v = (v << 1u) | ((xc  >> 1u) & 1u);
    v = (v << 1u) | (p.y & 1u);
    v = (v << 1u) | (xc  & 1u);
    return (float(v) + 0.5) * 0.015625;
}

float ActQuant(float v, float steps, float dither)
{
    steps = max(steps, 1.0);
    return saturate(floor(saturate(v) * steps + dither) / steps);
}

float3 ActQuantRGB(float3 c, float steps, float dither)
{
    return float3(ActQuant(c.r, steps, dither),
                  ActQuant(c.g, steps, dither),
                  ActQuant(c.b, steps, dither));
}

float ActLum(float3 c)
{
    return dot(c, float3(0.299, 0.587, 0.114));
}

float3 ActSaturate(float3 c, float amount)
{
    float l = ActLum(c);
    return lerp(float3(l, l, l), c, amount);
}

float2 ActRot(float2 p, float a)
{
    float s = sin(a);
    float c = cos(a);
    return float2(p.x * c - p.y * s, p.x * s + p.y * c);
}

float3 ActRamp3(float3 a, float3 b, float3 c, float t)
{
    t = saturate(t) * 2.0;
    float3 r = lerp(a, b, saturate(t));
    return lerp(r, c, saturate(t - 1.0));
}

float3 ActRamp4(float3 a, float3 b, float3 c, float3 d, float t)
{
    t = saturate(t) * 3.0;
    float3 r = lerp(a, b, saturate(t));
    r = lerp(r, c, saturate(t - 1.0));
    return lerp(r, d, saturate(t - 2.0));
}

float3 ActRamp5(float3 a, float3 b, float3 c, float3 d, float3 e, float t)
{
    t = saturate(t) * 4.0;
    float3 r = lerp(a, b, saturate(t));
    r = lerp(r, c, saturate(t - 1.0));
    r = lerp(r, d, saturate(t - 2.0));
    return lerp(r, e, saturate(t - 3.0));
}

float3 ActHue(float h)
{
    float3 k = frac(h + float3(0.0, 0.66666667, 0.33333333)) * 6.0 - 3.0;
    return saturate(abs(k) - 1.0);
}

float4 ActTex(float2 uv)
{
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    float4 c = SAMPLE_TEXTURE2D_LOD(_MainTex, sampler_MainTex, saturate(uv), 0);
    c.a *= inside;
    return c;
}

float ActAlpha(float2 uv)
{
    return ActTex(uv).a;
}

float ActAlphaSnap(float2 uv, float2 grid)
{
    return ActTex(ActSnap(uv, grid)).a;
}

// Толщина силуэта под пикселем: 0 снаружи и на самой кромке, 1 глубоко внутри.
// Считается 24 выборками альфы по двум кольцам - это дешёвая замена SDF, и её
// хватает на всё, чему нужно знать "далеко ли до края": фаски, внутренний свет,
// объём, затухание к кромке.
float ActThickness(float2 uv, float2 grid, float radiusCells)
{
    float cover = 0.0;

    [unroll] for (int k = 0; k < 12; k++)
    {
        float a = (float(k) + 0.5) * 0.52359878;
        float2 dir = float2(cos(a), sin(a));

        cover += step(0.35, ActAlpha(uv + dir * (radiusCells * 0.5) / grid));
        cover += step(0.35, ActAlpha(uv + dir * radiusCells / grid));
    }

    return cover * 0.04166667;
}

// Кромка силуэта шириной ровно в одну клетку, изнутри.
float ActRim(float2 uv, float2 grid)
{
    float here = step(0.35, ActAlphaSnap(uv, grid));

    float open = 0.0;
    open = max(open, 1.0 - step(0.35, ActAlpha(uv + float2( 1.0, 0.0) / grid)));
    open = max(open, 1.0 - step(0.35, ActAlpha(uv + float2(-1.0, 0.0) / grid)));
    open = max(open, 1.0 - step(0.35, ActAlpha(uv + float2( 0.0, 1.0) / grid)));
    open = max(open, 1.0 - step(0.35, ActAlpha(uv + float2( 0.0,-1.0) / grid)));

    return here * open;
}

// Собель по яркости на клеточной сетке. Нужен всем, кто рисует объект линиями.
float ActEdgeLuma(float2 uv, float2 grid)
{
    float2 e = 1.0 / grid;

    float tl = ActLum(ActTex(uv + float2(-e.x,  e.y)).rgb);
    float t  = ActLum(ActTex(uv + float2( 0.0,  e.y)).rgb);
    float tr = ActLum(ActTex(uv + float2( e.x,  e.y)).rgb);
    float l  = ActLum(ActTex(uv + float2(-e.x,  0.0)).rgb);
    float r  = ActLum(ActTex(uv + float2( e.x,  0.0)).rgb);
    float bl = ActLum(ActTex(uv + float2(-e.x, -e.y)).rgb);
    float b  = ActLum(ActTex(uv + float2( 0.0, -e.y)).rgb);
    float br = ActLum(ActTex(uv + float2( e.x, -e.y)).rgb);

    float gx = (tr + 2.0 * r + br) - (tl + 2.0 * l + bl);
    float gy = (bl + 2.0 * b + br) - (tl + 2.0 * t + tr);

    return sqrt(gx * gx + gy * gy);
}

// Нормаль рельефа из яркости спрайта. База для любого металла и любого стекла.
float3 ActReliefNormal(float2 uv, float2 grid, float strength)
{
    float2 e = 1.0 / grid;

    float lx = ActLum(ActTex(uv + float2(e.x, 0.0)).rgb) - ActLum(ActTex(uv - float2(e.x, 0.0)).rgb);
    float ly = ActLum(ActTex(uv + float2(0.0, e.y)).rgb) - ActLum(ActTex(uv - float2(0.0, e.y)).rgb);

    return normalize(float3(-lx * strength, -ly * strength, 1.0));
}

#endif
