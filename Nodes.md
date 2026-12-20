# Каталог ShaderPocket 1.1

В меню 225 нод. Встроенный Output создаётся автоматически. Всего проверено 226 типов, в том числе 122 новых по сравнению с архивом graph-update. Учитываются и собственные ноды ShaderPocket.

В столбце «Этап» указана доступность в текущем редакторе. Для матриц нужен промежуточный узел. Любой граф, в котором есть производные экрана, ограничен фрагментным этапом.

| Категория | Нода | Входы | Выходы | Этап | Новая |
|---|---|---|---|---|---|
| Artistic | Blackbody | Temperature | Out | V + F | + |
| Artistic | Blend | Base, Blend, Opacity | Out | V + F | + |
| Artistic | Channel Mixer | In, Red, Green, Blue | Out | V + F | + |
| Artistic | Color Mask | In, Mask Color, Range, Fuzziness | Out | V + F | + |
| Artistic | Colorspace Conversion | In | Out | V + F | + |
| Artistic | Contrast | In, Contrast | Out | V + F |  |
| Artistic | Dither | In, Screen Position | Out | V + F | + |
| Artistic | Fade Transition | Fade, Noise, Contrast | Out | V + F | + |
| Artistic | Grayscale | In | Out | V + F |  |
| Artistic | HSV To RGB | In | Out | V + F |  |
| Artistic | Hue | In, Offset | Out | V + F | + |
| Artistic | Invert Colors | In | Out | V + F |  |
| Artistic | Normal Blend | A, B | Out | V + F | + |
| Artistic | Normal From Height | In, Strength | Out | F | + |
| Artistic | Normal Reconstruct Z | In | Out | V + F | + |
| Artistic | Normal Strength | In, Strength | Out | V + F | + |
| Artistic | Normal Unpack | In | Out | V + F | + |
| Artistic | Overlay Blend | A, B | Out | V + F |  |
| Artistic | RGB To HSV | In | Out | V + F |  |
| Artistic | Replace Color | In, From, To, Range, Fuzziness | Out | V + F | + |
| Artistic | Saturation | In, Saturation | Out | V + F |  |
| Artistic | Screen Blend | A, B | Out | V + F |  |
| Artistic | White Balance | In, Temperature, Tint | Out | V + F | + |
| Channel | Alpha | In | Out | V + F |  |
| Channel | Append | A, B | Out | V + F | + |
| Channel | Blue | In | Out | V + F |  |
| Channel | Channel Mask | In | Out | V + F | + |
| Channel | Combine | R, G, B, A | RGBA, RGB, RG | V + F | + |
| Channel | Combine RGBA | R, G, B, A | Out | V + F |  |
| Channel | Flip | In | Out | V + F | + |
| Channel | Flip X | In | Out | V + F |  |
| Channel | Flip Y | In | Out | V + F |  |
| Channel | Green | In | Out | V + F |  |
| Channel | Red | In | Out | V + F |  |
| Channel | Replace Alpha | Color, Alpha | Out | V + F |  |
| Channel | Split | In | R, G, B, A | V + F | + |
| Channel | Swizzle | In | Out | V + F | + |
| Input | Bitangent Vector | — | Out | V + F | + |
| Input | Boolean | Value | Out | V + F | + |
| Input | Camera | — | Position, Direction, Near, Far | V + F | + |
| Input | Color | R, G, B, A | RGBA, R, G, B, A | V + F |  |
| Input | Constant | — | Out | V + F | + |
| Input | Dielectric Specular | Range, IOR | Out | V + F | + |
| Input | Float | Value | Out | V + F |  |
| Input | Instance ID | — | Out | V + F | + |
| Input | Integer | Value | Out | V + F | + |
| Input | Is Front Face | — | Out | F | + |
| Input | Keyword | On, Off | Out | V + F | + |
| Input | Metal Reflectance | — | Out | V + F | + |
| Input | Normal Vector | — | Out | V + F | + |
| Input | Object | — | Position, Scale | V + F | + |
| Input | One | — | Out | V + F |  |
| Input | Pi | — | Out | V + F |  |
| Input | Position | — | Out | V + F | + |
| Input | Screen | — | Width, Height | V + F | + |
| Input | Screen Position | — | Out | V + F |  |
| Input | Slider | Value, Min, Max | Out | V + F | + |
| Input | Surface Gradient Resolve Normal | Normal, Gradient Vector | Out | V + F | + |
| Input | Tangent Vector | — | Out | V + F | + |
| Input | Tau | — | Out | V + F |  |
| Input | Time | — | Time, Sine Time, Cosine Time, Delta Time, Smooth Delta | V + F |  |
| Input | UV | — | Out | V + F |  |
| Input | Vector 2 | X, Y | Out | V + F |  |
| Input | Vector 3 | X, Y, Z | Out | V + F |  |
| Input | Vector 4 | X, Y, Z, W | Out | V + F |  |
| Input | Vertex Color | — | Out | V + F | + |
| Input | Vertex ID | — | Out | V + F | + |
| Input | View Direction | — | Out | V + F | + |
| Input | View Vector | — | Out | V + F | + |
| Input | Zero | — | Out | V + F |  |
| Logic | All | In | Out | V + F | + |
| Logic | And | A, B | Out | V + F |  |
| Logic | Any | In | Out | V + F | + |
| Logic | Branch | Predicate, True, False | Out | V + F |  |
| Logic | Branch On Input Connection | Connection, Connected, Not Connected | Out | V + F | + |
| Logic | Comparison | A, B | Out | V + F | + |
| Logic | Equal | A, B | Out | V + F |  |
| Logic | Greater Than | A, B | Out | V + F |  |
| Logic | Is Infinite | In | Out | V + F | + |
| Logic | Is NaN | In | Out | V + F | + |
| Logic | Less Than | A, B | Out | V + F |  |
| Logic | Nand | A, B | Out | V + F | + |
| Logic | Not | In | Out | V + F |  |
| Logic | Or | A, B | Out | V + F |  |
| Logic | Xor | A, B | Out | V + F |  |
| Math | Absolute | In | Out | V + F |  |
| Math | Add | A, B | Out | V + F |  |
| Math | Arccosine | In | Out | V + F |  |
| Math | Arcsine | In | Out | V + F |  |
| Math | Arctangent | In | Out | V + F |  |
| Math | Arctangent 2 | A, B | Out | V + F |  |
| Math | Average | A, B | Out | V + F |  |
| Math | Ceiling | In | Out | V + F |  |
| Math | Clamp | In, Min, Max | Out | V + F |  |
| Math | Cosine | In | Out | V + F |  |
| Math | Cross Product | A, B | Out | V + F |  |
| Math | DDX | In | Out | F | + |
| Math | DDXY | In | Out | F | + |
| Math | DDY | In | Out | F | + |
| Math | Degrees To Radians | In | Out | V + F |  |
| Math | Difference | A, B | Out | V + F |  |
| Math | Distance | A, B | Out | V + F |  |
| Math | Divide | A, B | Out | V + F |  |
| Math | Dot Product | A, B | Out | V + F |  |
| Math | Exp2 | In | Out | V + F |  |
| Math | Exponential | In | Out | V + F |  |
| Math | Floor | In | Out | V + F |  |
| Math | Fraction | In | Out | V + F |  |
| Math | Fresnel Effect | Normal, View Dir, Power | Out | V + F | + |
| Math | Fwidth | In | Out | F | + |
| Math | Hard Light | A, B | Out | V + F |  |
| Math | Hyperbolic Cosine | In | Out | V + F | + |
| Math | Hyperbolic Sine | In | Out | V + F | + |
| Math | Hyperbolic Tangent | In | Out | V + F | + |
| Math | Hypotenuse | A, B | Out | V + F |  |
| Math | Inverse Lerp | A, B, T | Out | V + F | + |
| Math | Length | In | Out | V + F |  |
| Math | Length Squared | In | Out | V + F |  |
| Math | Lerp | A, B, T | Out | V + F |  |
| Math | Log | In | Out | V + F |  |
| Math | Log2 | In | Out | V + F |  |
| Math | Maximum | A, B | Out | V + F |  |
| Math | Minimum | A, B | Out | V + F |  |
| Math | Modulo | A, B | Out | V + F |  |
| Math | Multiply | A, B | Out | V + F |  |
| Math | Negate | In | Out | V + F |  |
| Math | Noise Sine Wave | In, Min, Max | Out | V + F | + |
| Math | Normalize | In | Out | V + F |  |
| Math | One Minus | In | Out | V + F |  |
| Master | Output | Position, Normal, Tangent, Base Color, Alpha | — | V + F |  |
| Math | Ping Pong | A, B | Out | V + F |  |
| Math | Posterize | In, Steps | Out | V + F |  |
| Math | Power | A, B | Out | V + F |  |
| Math | Projection | A, B | Out | V + F | + |
| Math | Radians To Degrees | In | Out | V + F |  |
| Math | Random Range | Seed, Min, Max | Out | V + F | + |
| Math | Reciprocal | In | Out | V + F |  |
| Math | Reciprocal Square Root | In | Out | V + F |  |
| Math | Reflect | In, Normal | Out | V + F |  |
| Math | Reflection | In, Normal | Out | V + F | + |
| Math | Refract | In, Normal, IOR | Out | V + F | + |
| Math | Rejection | A, B | Out | V + F | + |
| Math | Remainder | A, B | Out | V + F | + |
| Math | Remap | In, In Min, In Max, Out Min, Out Max | Out | V + F |  |
| Math | Rotate About Axis | In, Axis, Rotation | Out | V + F | + |
| Math | Round | In | Out | V + F |  |
| Math | Saturate | In | Out | V + F |  |
| Math | Sawtooth Wave | In | Out | V + F | + |
| Math | Sign | In | Out | V + F |  |
| Math | Sine | In | Out | V + F |  |
| Math | Smoothstep | Edge1, Edge2, In | Out | V + F |  |
| Math | Sphere Mask | Coords, Center, Radius, Hardness | Out | V + F | + |
| Math | Square Root | In | Out | V + F |  |
| Math | Square Wave | In | Out | V + F | + |
| Math | Step | Edge, In | Out | V + F |  |
| Math | Subtract | A, B | Out | V + F |  |
| Math | Tangent | In | Out | V + F |  |
| Math | Transform | In | Out | V + F | + |
| Math | Triangle Wave | In | Out | V + F | + |
| Math | Truncate | In | Out | V + F |  |
| Matrix | Matrix 2x2 | Row 0, Row 1 | Out | V + F | + |
| Matrix | Matrix 3x3 | Row 0, Row 1, Row 2 | Out | V + F | + |
| Matrix | Matrix 4x4 | Row 0, Row 1, Row 2, Row 3 | Out | V + F | + |
| Matrix | Matrix Construction | A, B, C, D | 4x4, 3x3, 2x2 | V + F | + |
| Matrix | Matrix Determinant | Matrix | Out | V + F | + |
| Matrix | Matrix Split | Matrix | M0, M1, M2, M3 | V + F | + |
| Matrix | Matrix Transpose | Matrix | Out | V + F | + |
| Matrix | Transformation Matrix | — | Out | V + F | + |
| Procedural | Checkerboard | UV, Frequency, Color A, Color B | Out | V + F |  |
| Procedural | Ellipse | UV, Width, Height | Out | V + F |  |
| Procedural | Fresnel Approximation | UV, Power | Out | V + F |  |
| Procedural | Gradient Noise | UV, Scale | Out | V + F |  |
| Procedural | Linear Gradient | UV | Out | V + F |  |
| Procedural | Noise | UV | Out | V + F |  |
| Procedural | Polygon | UV, Sides, Width, Height | Out | V + F | + |
| Procedural | Radial Gradient | UV | Out | V + F |  |
| Procedural | Rectangle | UV, Width, Height | Out | V + F |  |
| Procedural | Rounded Polygon | UV, Sides, Width, Height, Roundness | Out | V + F | + |
| Procedural | Rounded Rectangle | UV, Width, Height, Radius | Out | V + F | + |
| Procedural | Simple Noise | UV, Scale | Out | V + F |  |
| Procedural | Voronoi | UV, Angle Offset, Cell Density | Out, Cells | V + F |  |
| Surface | Circle Pupil Animation | UV, Pupil Radius, Aperture, Max, Min | Out | V + F | + |
| Surface | Cornea Refraction | Position, View Dir, Normal, IOR, Plane Offset | Out | V + F | + |
| Surface | Iris Limbal Ring | UV, View Dir, Size, Fade, Intensity | Out | V + F | + |
| Surface | Iris Offset | UV, Offset | Out | V + F | + |
| Surface | Iris Out Of Bound Color Clamp | UV, Iris Color, Clamp Color | Out | V + F | + |
| Surface | Iris UV Location | Position, Radius | Out | V + F | + |
| Surface | Sclera Iris Blend | Sclera Color, Sclera Normal, Sclera Smoothness, Iris Color, Iris Normal, Cornea Smoothness, Radius, Position | Color, Normal, Smoothness, Iris Mask | V + F | + |
| Surface | Sclera Limbal Ring | Position, View Dir, Radius, Size, Fade, Intensity | Out | V + F | + |
| Surface | Sclera UV Location | Position | Out | V + F | + |
| Surface | ThreadMapDetail | UV, Texture, Use Thread Map, Base Normal, Smoothness, Alpha, AO, AO Strength, Normal Strength, Smoothness Strength | Normal, Smoothness, Ambient Occlusion, Alpha | V + F | + |
| Texture | Calculate Level Of Detail Texture 2D | UV, Texture | Out | F | + |
| Texture | Cubemap Asset | — | Texture | V + F | + |
| Texture | Fresnel Equation | Normal, View Dir, IOR, F0, K | Out | V + F | + |
| Texture | Gather Texture 2D | UV, Texture | R, G, B, A | F | + |
| Texture | Gradient | Time | Gradient | V + F | + |
| Texture | Normal From Texture | UV, Offset, Strength, Texture | Out | V + F | + |
| Texture | Parallax Mapping | UV, Amplitude, View Dir, Texture | Out | V + F | + |
| Texture | Parallax Occlusion Mapping | UV, Amplitude, View Dir, Steps, Texture | UV, Depth | F | + |
| Texture | Sample Cubemap | Direction, Texture | RGBA, R, G, B, A | V + F | + |
| Texture | Sample Gradient | Gradient, Time | RGBA, R, G, B, A | V + F | + |
| Texture | Sample Reflected Cubemap | Normal, View Dir, Texture | RGBA, R, G, B, A | V + F | + |
| Texture | Sample Texture 2D | UV, Texture, Sampler | RGBA, R, G, B, A | V + F | + |
| Texture | Sample Texture 2D Array | UV, Index, Texture | RGBA, R, G, B, A | V + F | + |
| Texture | Sample Texture 2D LOD | UV, LOD, Texture, Sampler | RGBA, R, G, B, A | V + F | + |
| Texture | Sample Texture 3D | UVW, Texture | RGBA, R, G, B, A | V + F | + |
| Texture | Sampler State | — | Out | V + F | + |
| Texture | Split Texture Transform | Texture | Texture, Tiling, Offset | V + F | + |
| Texture | Texture 2D Array Asset | — | Texture | V + F | + |
| Texture | Texture 2D Asset | Tiling, Offset | Texture | V + F | + |
| Texture | Texture 3D Asset | — | Texture | V + F | + |
| Texture | Texture Size | Texture | Width, Height, Texel Width, Texel Height | V + F | + |
| Texture | Triplanar | Position, Normal, Tile, Blend, Texture | Out | V + F | + |
| UV | Flipbook | UV, Width, Height, Tile | Out | V + F |  |
| UV | Polar Coordinates | UV, Center, Radial Scale, Length Scale | Out | V + F |  |
| UV | Radial Shear | UV, Center, Strength, Offset | Out | V + F | + |
| UV | Rotate | UV, Center, Rotation | Out | V + F |  |
| UV | Spherize | UV, Center, Strength, Offset | Out | V + F | + |
| UV | Tiling And Offset | UV, Tiling, Offset | Out | V + F |  |
| UV | Twirl | UV, Center, Strength, Offset | Out | V + F |  |
| UV | UVCombine | Tiling, Offset | Out | V + F | + |
| Utility | Custom Function | A, B, UV, Time | Out | V + F | + |
| Utility | Dropdown | A, B | Out | V + F | + |
| Utility | Emission | Color, Intensity | Out | V + F | + |
| Utility | Preview | In | Out | V + F | + |
| Utility | Redirect | In | Out | V + F | + |

## Что осталось за пределами сборки

Сверка названий по [оглавлению Shader Graph 17.3](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Node-Library.html). Рассмотрены отдельные страницы нод внутри Node Library до раздела Block. У блоков Master Stack отдельная структура. Сходство названий не означает идентичное поведение. Property создаётся через Blackboard, Sub Graph собирается из выделенных нод.

Эти позиции из оглавления отсутствуют как самостоятельные ноды в ShaderPocket. Для многих нужны ресурсы сцены, рендерера, UI Toolkit или XR.

- [Self](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Custom-Render-Texture-Self-Node.html)
- [Size](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Custom-Render-Texture-Size-Node.html)
- [Slice Index / Cubemap Face](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Slice-Index-Cubemap-Face-Node.html)
- [Custom Color Buffer](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Custom-Color-Buffer-Node.html)
- [Custom Depth Buffer](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/HD-Custom-Depth-Node.html)
- [Diffusion Profile](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Diffusion-Profile-Node.html)
- [Exposure](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Exposure-Node.html)
- [HD Sample Buffer](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/HD-Sample-Buffer-Node.html)
- [HD Scene Color](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/HD-Scene-Color-Node.html)
- [HD Scene Depth](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/HD-Scene-Depth-Node.html)
- [Ambient](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Ambient-Node.html)
- [Baked GI](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Baked-GI-Node.html)
- [Main Light Direction](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Main-Light-Direction-Node.html)
- [Reflection Probe](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Reflection-Probe-Node.html)
- [Compute Deformation](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Compute-Deformation-Node.html)
- [Linear Blend Skinning](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Linear-Blend-Skinning-Node.html)
- [Sprite Skinning](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Sprite-Skinning-Node.html)
- [Eye Index](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Eye-Index-Node.html)
- [Fog](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Fog-Node.html)
- [Scene Color](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Scene-Color-Node.html)
- [Scene Depth](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Scene-Depth-Node.html)
- [Scene Depth Difference](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Scene-Depth-Difference-Node.html)
- [Sample Virtual Texture](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Sample-Virtual-Texture-Node.html)
- [Element Layout UV](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/element-layout-uv-node.html)
- [Element Texture Size](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/element-texture-size-node.html)
- [Element Texture UV](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/element-texture-uv-node.html)
- [URP Sample Buffer](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/URP-Sample-Buffer-Node.html)
- [Material Quality](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Material-Quality-Keyword-Node.html)
- [Raytracing Quality](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Raytracing-Quality-Keyword-Node.html)
- [Terrain Texture](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Terrain-Texture-Node.html)
- [Default Bitmap Text](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/default-bitmap-text-node.html)
- [Default Gradient](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/default-gradient-node.html)
- [Default SDF Text](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/default-sdf-text-node.html)
- [Default Solid](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/default-solid-node.html)
- [Default Texture](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/default-texture-node.html)
- [Is Forced Gamma](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/is-forced-gamma-node.html)
- [Render Type](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/render-type-node.html)
- [Render Type Branch](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/render-type-branch-node.html)
- [Sample Element Texture](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/sample-element-texture-node.html)
- [EyeSurfaceTypeDebug](https://docs.unity3d.com/Packages/com.unity.shadergraph@17.3/manual/Eye-Surface-Type-Debug-Node.html)
