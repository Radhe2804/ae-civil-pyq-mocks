/* ============================================================================
   Curated Master Formula Charts & Quick-Reference Cheat Sheets (AE-1 to AE-20)
   Covers high-yield equations, IS/IRC code limits, standard constants, and traps.
   ============================================================================ */
window.__FORMULA_CHARTS = {
  'AE-1': {
    title: 'Engineering Mechanics',
    sections: [
      {
        heading: 'Equilibrium, Friction & Kinematics',
        rows: [
          ['Equilibrium (2D)', '$\\sum F_x = 0,\\; \\sum F_y = 0,\\; \\sum M = 0$', 'Coplanar non-concurrent forces'],
          ['Lami’s Theorem', '$\\dfrac{F_1}{\\sin\\alpha} = \\dfrac{F_2}{\\sin\\beta} = \\dfrac{F_3}{\\sin\\gamma}$', '3 concurrent coplanar forces in equilibrium'],
          ['Limiting Friction', '$F_{\\max} = \\mu_s N,\\; \\tan\\phi = \\mu_s$', 'Static friction $F = mg\\sin\\theta$ if block is stationary'],
          ['Angle of Repose', '$\\alpha = \\phi = \\tan^{-1}(\\mu_s)$', 'Motion begins when slope angle $> \\phi$'],
          ['Equations of Motion', '$v = u + at,\\; s = ut + \\frac{1}{2}at^2,\\; v^2 = u^2 + 2as$', 'Constant acceleration only'],
          ['Projectile Range', '$R = \\dfrac{u^2\\sin 2\\theta}{g},\\; H = \\dfrac{u^2\\sin^2\\theta}{2g}$', 'Max range at $\\theta = 45^\\circ$'],
          ['Atwood Machine', '$a = \\dfrac{M - m}{M + m}g,\\; T = \\dfrac{2Mm}{M + m}g$', '$M > m$, massless frictionless pulley'],
          ['Coeff. of Restitution', '$e = \\dfrac{v_2 - v_1}{u_1 - u_2}$', '$e=1$ elastic, $e=0$ perfectly plastic'],
        ],
      },
      {
        heading: 'Centroid & Moment of Inertia (I)',
        rows: [
          ['Rectangle ($b \\times d$)', '$I_{xx} = \\dfrac{bd^3}{12},\\; I_{\\text{base}} = \\dfrac{bd^3}{3}$', '$Z = \\dfrac{bd^2}{6},\\; r = \\dfrac{d}{\\sqrt{12}}$'],
          ['Triangle ($b \\times h$)', '$I_{cg} = \\dfrac{bh^3}{36},\\; I_{\\text{base}} = \\dfrac{bh^3}{12}$', 'Centroid at $h/3$ from base'],
          ['Circle (dia $D$)', '$I_{xx} = \\dfrac{\\pi D^4}{64},\\; J = \\dfrac{\\pi D^4}{32}$', '$Z = \\dfrac{\\pi D^3}{32},\\; r = \\dfrac{D}{4}$'],
          ['Parallel Axis Theorem', '$I_{AA} = I_{cg} + A h^2$', 'Shift only from centroidal axis'],
        ],
      },
    ],
  },

  'AE-2': {
    title: 'Solid Mechanics (SOM)',
    sections: [
      {
        heading: 'Elastic Constants & Axial Deformation',
        rows: [
          ['Hooke’s Law & Elongation', '$\\Delta L = \\dfrac{PL}{AE},\\; \\sigma = E\\varepsilon$', 'Self-weight bar: $\\Delta L = \\dfrac{\\gamma L^2}{2E}$'],
          ['Thermal Stress', '$\\sigma = E\\alpha\\Delta T$', 'Only if bar is restrained from expanding'],
          ['Elastic Constants', '$E = 2G(1+\\mu) = 3K(1-2\\mu) = \\dfrac{9KG}{3K+G}$', 'Poisson’s ratio $\\mu$: steel $0.3$, concrete $0.15\\text{–}0.2$, cork $0$'],
          ['Volumetric Strain', '$\\varepsilon_v = \\varepsilon_x + \\varepsilon_y + \\varepsilon_z = \\dfrac{\\sigma(1-2\\mu)}{E}$', 'Incompressible if $\\mu = 0.5$'],
          ['Mohr’s Circle & Principal', '$\\sigma_{1,2} = \\dfrac{\\sigma_x+\\sigma_y}{2} \\pm \\sqrt{\\left(\\dfrac{\\sigma_x-\\sigma_y}{2}\\right)^2 + \\tau_{xy}^2}$', '$\\tau_{\\max} = R = \\dfrac{\\sigma_1 - \\sigma_2}{2}$'],
        ],
      },
      {
        heading: 'Bending, Shear, Torsion & Columns',
        rows: [
          ['Bending Equation', '$\\dfrac{M}{I} = \\dfrac{\\sigma}{y} = \\dfrac{E}{R}$', 'Pure bending; neutral axis passes through CG'],
          ['Shear Stress in Beams', '$\\tau = \\dfrac{VA\\bar{y}}{Ib}$', 'Max: Rect $= 1.5\\tau_{\\text{avg}}$; Circle $= \\frac{4}{3}\\tau_{\\text{avg}}$'],
          ['Torsion (Circular Shaft)', '$\\dfrac{T}{J} = \\dfrac{\\tau}{R} = \\dfrac{G\\theta}{L}$', 'Power $P = \\dfrac{2\\pi NT}{60}$ W'],
          ['Euler Buckling Load', '$P_e = \\dfrac{\\pi^2 EI}{L_e^2}$', '$L_e$: Pin-Pin $L$, Fix-Fix $0.5L$, Fix-Pin $L/\\sqrt{2}$, Fix-Free $2L$'],
          ['Thin Cylinder ($d, t, p$)', '$\\sigma_h = \\dfrac{pd}{2t},\\; \\sigma_l = \\dfrac{pd}{4t}$', '$\\sigma_h = 2\\sigma_l$; Spherical: $\\sigma = \\dfrac{pd}{4t}$'],
          ['Strain Energy (Axial)', '$U = \\dfrac{\\sigma^2}{2E} \\times V$', 'Impact factor $= 1 + \\sqrt{1 + \\frac{2h}{\\delta_{st}}}$; sudden $= 2$'],
          ['Beam Max BM (Standard)', 'SS + Pt $P$ at mid: $PL/4$; UDL: $wL^2/8$', 'Cantilever + Pt: $PL$; UDL: $wL^2/2$'],
          ['Triangular UDL (SS)', 'Max BM at $x = L/\\sqrt{3}$ from zero end', '$M_{\\max} = \\dfrac{wL^2}{9\\sqrt{3}}$'],
        ],
      },
    ],
  },

  'AE-3': {
    title: 'Structural Analysis',
    sections: [
      {
        heading: 'Indeterminacy & Classical Methods',
        rows: [
          ['Static Indet. (2D Frame)', '$D_s = (3m + r) - 3j - c$', '2D Truss: $D_s = (m + r) - 2j$'],
          ['Kinematic Indet. (2D)', '$D_k = 3j - r - m$ (inextensible)', 'DOF without axial strain'],
          ['Three-Moment Equation', '$M_A L_1 + 2M_B(L_1+L_2) + M_C L_2 = -6\\left(\\frac{A_1\\bar{x}_1}{L_1}+\\frac{A_2\\bar{x}_2}{L_2}\\right)$', 'Continuous beams'],
          ['Slope-Deflection Eq.', '$M_{AB} = FEM_{AB} + \\dfrac{2EI}{L}(2\\theta_A + \\theta_B - \\frac{3\\Delta}{L})$', 'Clockwise moments +ve'],
          ['Moment Distribution', '$DF = \\dfrac{k}{\\sum k}$, Carry-over $= +\\frac{1}{2}$ (far fixed)', 'Far pinned: $k = \\frac{3EI}{L}$, COF $= 0$'],
          ['Castigliano’s 1st Thm', '$\\Delta = \\dfrac{\\partial U}{\\partial P},\\; \\theta = \\dfrac{\\partial U}{\\partial M}$', 'Linear elastic structures'],
          ['Three-Hinged Arch (Parabolic)', '$H = \\dfrac{wL^2}{8h}$ (full UDL)', 'Zero BM everywhere under full UDL'],
          ['Muller-Breslau Principle', 'ILD for force/moment = deflected shape', 'Release constraint & apply unit disp.'],
        ],
      },
      {
        heading: 'Standard Beam Deflections ($\\delta$) & Slopes ($\\theta$)',
        rows: [
          ['Cantilever + End Pt $P$', '$\\delta = \\dfrac{PL^3}{3EI},\\; \\theta = \\dfrac{PL^2}{2EI}$', 'Linear moment diagram'],
          ['Cantilever + Full UDL $w$', '$\\delta = \\dfrac{wL^4}{8EI},\\; \\theta = \\dfrac{wL^3}{6EI}$', 'Parabolic moment'],
          ['SS Beam + Mid Pt $P$', '$\\delta = \\dfrac{PL^3}{48EI},\\; \\theta = \\dfrac{PL^2}{16EI}$', 'Max at midspan'],
          ['SS Beam + Full UDL $w$', '$\\delta = \\dfrac{5wL^4}{384EI},\\; \\theta = \\dfrac{wL^3}{24EI}$', 'Fixed-fixed UDL: $\\delta = \\frac{wL^4}{384EI}$, FEM $= \\frac{wL^2}{12}$'],
          ['Fixed-Fixed + Mid Pt $P$', '$\\delta = \\dfrac{PL^3}{192EI}$, FEM $= \\dfrac{PL}{8}$', '$4\\times$ stiffer than simply supported'],
        ],
      },
    ],
  },

  'AE-4': {
    title: 'Construction Materials & Management',
    sections: [
      {
        heading: 'Cement, Concrete & Bricks (Key IS Limits)',
        rows: [
          ['OPC Bogue Compounds', '$C_3S$ (early), $C_2S$ (late/low heat), $C_3A$ (flash/sulfate), $C_4AF$ (color)', 'Water req: $C_3S$ & $C_2S$ ~21–24%'],
          ['Setting Time (OPC, IS 269)', 'Initial $\\ge 30$ min; Final $\\le 600$ min (10 hr)', 'Soundness (Le Chatelier) $\\le 10$ mm'],
          ['Fineness (Blaine / Sieve)', '$\\ge 225\\text{ m}^2/\\text{kg}$; IS 90 $\\mu$m residue $\\le 10\\%$', 'Normal consistency: $P \\approx 26\\text{–}33\\%$'],
          ['Vicat Water Ratios', 'Setting: $0.85P$; Soundness: $0.78P$', 'Compression cube: $(P/4 + 3)\\%$'],
          ['Slump & Workability', 'Very low: 0–25; Low: 25–50; Med: 50–100; High: 100–175 mm', 'Compacting factor: 0.78–0.95'],
          ['Standard Brick (IS 1077)', 'Modular: $19\\times 9\\times 9$ cm; Nominal: $20\\times 10\\times 10$ cm', '1st class water abs $\\le 20\\%$; strength $\\ge 10.5$ MPa'],
          ['Timber Defects / Seasoning', 'Moisture content for structural use: $10\\text{–}12\\%$', 'Heartwood stronger than sapwood'],
          ['Lime Classification', 'Class A (Hydraulic), B (Semi-hyd.), C (Fat/Pure)', 'Fat lime slakes vigorously; used in whitewash'],
        ],
      },
      {
        heading: 'PERT / CPM & Construction Management',
        rows: [
          ['PERT Expected Time', '$t_e = \\dfrac{t_o + 4t_m + t_p}{6},\\; \\sigma = \\dfrac{t_p - t_o}{6}$', 'Follows Beta distribution; project follows Normal'],
          ['Total Float ($TF$)', '$TF = LS - ES = LF - EF$', 'Critical path has $TF = 0$ (longest duration)'],
          ['Free Float ($FF$)', '$FF = ES_j - EF_i = TF - \\text{Slack}_j$', 'Independent Float: $IF = FF - \\text{Slack}_i$'],
          ['Crashing Cost Slope', '$\\text{Slope} = \\dfrac{C_c - C_n}{T_n - T_c}$', 'Crash activity on critical path with <strong>min</strong> slope'],
          ['EOQ (Inventory)', '$EOQ = \\sqrt{\\dfrac{2DS}{H}}$', '$D$ = annual demand, $S$ = order cost, $H$ = holding cost'],
          ['Depreciation (SLM)', '$D = \\dfrac{C - S}{n}$', 'DBM: $d = 1 - (S/C)^{1/n}$'],
          ['Tender / Earnest Money', 'EMD typically $1\\text{–}2\\%$; Security deposit $5\\text{–}10\\%$', 'Retention money held for defects liability period'],
        ],
      },
    ],
  },

  'AE-5': {
    title: 'Concrete Structures (RCC — IS 456:2000)',
    sections: [
      {
        heading: 'Concrete Properties & Limit State Factors',
        rows: [
          ['Modulus of Elasticity', '$E_c = 5000\\sqrt{f_{ck}}$ MPa', 'Flexural tensile: $f_{cr} = 0.7\\sqrt{f_{ck}}$ MPa'],
          ['Partial Safety Factors', 'Concrete $\\gamma_m = 1.5$; Steel $\\gamma_m = 1.15$', 'Design strength: $f_c = 0.446 f_{ck}$, $f_{st} = 0.87 f_y$'],
          ['Limiting NA ($x_{u,\\max}/d$)', 'Fe 250: $0.53$; Fe 415: $0.48$; Fe 500: $0.46$', 'Fe 550: $0.44$'],
          ['$M_{u,\\lim}$ (Rectangular)', 'Fe 250: $0.148$; Fe 415: $0.138$; Fe 500: $0.133\\, f_{ck}bd^2$', 'Stress block depth $= 0.42 x_u$'],
          ['Max Strain Limits', 'Flexure concrete: $0.0035$; Axial: $0.002$', 'Steel yield strain: $\\dfrac{0.87 f_y}{E_s} + 0.002$'],
          ['Min & Max Beam Steel', '$A_{st,\\min} = \\dfrac{0.85 bd}{f_y}$; Max $= 0.04 bD$', 'Side face reinf if depth $> 750$ mm ($0.1\\%$)'],
        ],
      },
      {
        heading: 'Shear, Bond, Slabs, Columns & Footings',
        rows: [
          ['Nominal Shear Stress', '$\\tau_v = \\dfrac{V_u}{bd}$ (always <strong>effective</strong> depth $d$)', 'Check against $\\tau_c$ and $\\tau_{c,\\max}$'],
          ['Development Length', '$L_d = \\dfrac{\\phi\\,\\sigma_s}{4\\tau_{bd}}$', 'Increase $\\tau_{bd}$ by $+60\\%$ for HYSD, $+25\\%$ for compression'],
          ['Span / Effective Depth', 'Cantilever: $7$; SS: $20$; Continuous: $26$', 'Reduce for spans $> 10$ m (multiply by $10/\\text{span}$)'],
          ['Slabs Min Steel & Spacing', 'Fe 250: $0.15\\%$; Fe 415/500: $0.12\\%$ of gross area', 'Max bar dia $\\le D/8$; Main spacing $\\le \\min(3d, 300)$ mm'],
          ['Columns (IS 456)', 'Short if $L_e/D < 12$; Longitudinal steel: $0.8\\%\\text{–}6\\%$', 'Min bars: 4 (rect), 6 (circ); Min dia $12$ mm'],
          ['Tie Pitch & Dia', 'Dia $\\ge \\max(\\phi_L/4, 6\\text{ mm})$', 'Pitch $\\le \\min(b, 16\\phi_L, 300\\text{ mm})$'],
          ['Nominal Cover (Min)', 'Mild: 20; Moderate: 30; Severe: 45; V. Severe: 50; Extreme: 75 mm', 'Columns min 40 mm; Footings min 50 mm'],
        ],
      },
    ],
  },

  'AE-6': {
    title: 'Steel Structures (IS 800:2007)',
    sections: [
      {
        heading: 'Material, Factors & Connections',
        rows: [
          ['Steel Constants', '$E = 2\\times 10^5$ MPa, $G = 0.769\\times 10^5$ MPa, $\\mu = 0.3$', 'Density $= 7850\\text{ kg/m}^3$, $\\alpha = 12\\times 10^{-6}/^\\circ$C'],
          ['Partial Safety ($\\gamma_m$)', '$\\gamma_{m0} = 1.10$ (yield/buckling), $\\gamma_{m1} = 1.25$ (ultimate)', 'Bolts/welds: $\\gamma_{mb} = 1.25$, $\\gamma_{mw} = 1.25$ (shop) / $1.5$ (site)'],
          ['Bolt Pitch & Edge Dist.', 'Min pitch $= 2.5d$; Max pitch $= \\min(16t, 200)$ comp / $(12t, 200)$', 'Min edge: $1.5d_0$ (machine) / $1.7d_0$ (hand)'],
          ['Fillet Weld Size & Throat', 'Throat $t_t = k \\cdot s$ ($k = 0.70$ for $60^\\circ\\text{–}90^\\circ$)', 'Min size 3 mm; Max $t - 1.5$ mm (square edge)'],
          ['Fillet Weld Design Str.', '$f_{wd} = \\dfrac{f_u}{\\sqrt{3}\\,\\gamma_{mw}}$', 'Load capacity $= L_w \\cdot t_t \\cdot f_{wd}$'],
          ['Shape Factor ($S = Z_p/Z_e$)', 'Rect: $1.5$; Solid circle: $1.70$; Triangle: $2.34$; I-sec: $\\approx 1.12\\text{–}1.15$', 'Hollow tube: $\\approx 1.27$; Diamond: $2.0$'],
        ],
      },
      {
        heading: 'Compression, Tension & Slenderness Limits',
        rows: [
          ['Effective Length ($L_e$)', 'Restrained both: $0.65L$ (theo $0.5$); Fixed-Free: $2.0L$', 'Restrained+Hinged: $0.8L$; Hinged-Hinged: $1.0L$'],
          ['Max Slenderness ($\\lambda = KL/r$)', 'DL+LL comp: $180$; Wind/seismic comp: $250$', 'Tension reversal (wind): $350$; Pure tension: $400$'],
          ['Lacing / Battening', 'Lacing angle: $40^\\circ\\text{–}70^\\circ$; $\\lambda_{\\text{local}} \\le 145$', 'Transverse shear $= 2.5\\%$ of axial column load'],
          ['Web Shear Buckling', 'Check if $d/t_w > 67\\varepsilon$ (unstiffened)', '$\\varepsilon = \\sqrt{250/f_y}$'],
          ['Collapse Load (Plastic)', 'SS + mid Pt: $4M_p/L$; SS + UDL: $8M_p/L^2$', 'Fixed + mid Pt: $8M_p/L$; Fixed + UDL: $16M_p/L^2$'],
        ],
      },
    ],
  },

  'AE-7': {
    title: 'Soil Mechanics',
    sections: [
      {
        heading: 'Index Properties & Phase Relations',
        rows: [
          ['Core Identity', '$Se = wG$', '$S=1$ saturated, $S=0$ dry'],
          ['Dry & Bulk Unit Weight', '$\\gamma_d = \\dfrac{G\\gamma_w}{1+e} = \\dfrac{\\gamma}{1+w}$, $\\gamma_{\\text{sat}} = \\dfrac{(G+e)\\gamma_w}{1+e}$', '$\\gamma\' = \\gamma_{\\text{sat}} - \\gamma_w = \\dfrac{(G-1)\\gamma_w}{1+e}$'],
          ['Porosity & Void Ratio', '$n = \\dfrac{e}{1+e},\\; e = \\dfrac{n}{1-n}$', 'Relative density: $I_D = \\dfrac{e_{\\max}-e}{e_{\\max}-e_{\\min}}$'],
          ['Atterberg Limits', '$I_P = w_L - w_P,\\; I_L = \\dfrac{w - w_P}{I_P},\\; I_C = \\dfrac{w_L - w}{I_P}$', '$I_L + I_C = 1$; A-line: $I_P = 0.73(w_L - 20)$'],
          ['Activity & Sensitivity', '$A = \\dfrac{I_P}{\\%\\text{clay }<2\\mu\\text{m}},\\; S_t = \\dfrac{q_{u,\\text{undist}}}{q_{u,\\text{remould}}}$', 'Sensitive clay: $S_t > 4$; Quick: $S_t > 16$'],
          ['Uniformity & Curvature', '$C_u = \\dfrac{D_{60}}{D_{10}},\\; C_c = \\dfrac{D_{30}^2}{D_{60}D_{10}}$', 'Well-graded gravel: $C_u > 4$; Sand: $C_u > 6$; $1 \\le C_c \\le 3$'],
        ],
      },
      {
        heading: 'Permeability, Consolidation, Shear & Earth Pressure',
        rows: [
          ['Darcy & Seepage Vel.', '$v = ki,\\; v_s = \\dfrac{v}{n} > v$', 'Constant head: $k = \\dfrac{QL}{Aht}$'],
          ['Falling Head Test', '$k = 2.303\\dfrac{aL}{At}\\log_{10}\\dfrac{h_1}{h_2}$', 'Layered: $k_H > k_V$ always'],
          ['Critical Gradient (Quicksand)', '$i_c = \\dfrac{G-1}{1+e} = \\dfrac{\\gamma\'}{\\gamma_w}$', 'Normally $\\approx 1.0$; $i_{\\text{perm}} = i_c / FS$'],
          ['Consolidation Settlement', '$\\Delta H = \\dfrac{H_0 C_c}{1+e_0}\\log_{10}\\dfrac{\\sigma_0\'+\\Delta\\sigma}{\sigma_0\'}$', 'Time factor $T_v = \\dfrac{C_v t}{d^2}$ ($U=50\\% \\Rightarrow T_v=0.197$)'],
          ['Mohr-Coulomb Strength', '$\\tau_f = c\' + \\sigma\'\\tan\\phi\'$', 'UCC: $c_u = q_u/2$ ($\\phi_u = 0$ clay)'],
          ['Rankine Earth Pressure', '$K_a = \\dfrac{1-\\sin\\phi}{1+\\sin\\phi},\\; K_p = \\dfrac{1}{K_a}$', '$K_a K_p = 1$; $K_0 = 1 - \\sin\\phi$ (NC)'],
          ['Tension Crack (Clay)', '$z_c = \\dfrac{2c}{\\gamma\\sqrt{K_a}}$, unsupported cut $= 2z_c$', 'Rankine active thrust $= \\frac{1}{2}K_a\\gamma H^2 - 2cH\\sqrt{K_a}$'],
        ],
      },
    ],
  },

  'AE-8': {
    title: 'Foundation Engineering',
    sections: [
      {
        heading: 'Bearing Capacity, Piles & Exploration',
        rows: [
          ['Terzaghi (Strip Footing)', '$q_{ult} = cN_c + qN_q + 0.5\\gamma BN_\\gamma$', 'Square: $1.3cN_c + qN_q + 0.4\\gamma BN_\\gamma$; Circ: $0.3\\gamma BN_\\gamma$'],
          ['Pure Clay ($\\phi=0$)', '$N_c = 5.7$ (Terzaghi) / $5.14$ (Skempton), $N_q=1, N_\\gamma=0$', 'Net safe: $q_{ns} = \\dfrac{q_{nu}}{FS}$'],
          ['Water Table Effect', 'At base ($z=0$): use $\\gamma\'$ in 3rd term (halves $\\gamma$ term)', 'At ground ($D_f=0$): both 2nd & 3rd terms use $\\gamma\'$'],
          ['Pile Static Capacity', '$Q_u = Q_p + Q_s = cN_c A_p + \\alpha c A_s$', 'Efficiency (Converse-Labarre); Group settlement $> $ single'],
          ['Under-reamed / Neg. Friction', 'Downward drag on pile in soft consolidating soil', 'Reduces net allowable pile load'],
          ['SPT ($N$-Value) Corrections', 'Overburden + Dilatancy (if $N > 15$ in submerged fine sand)', '$N_{\\text{corr}} = 15 + 0.5(N\' - 15)$'],
          ['Area Ratio (Sampler)', '$A_r = \\dfrac{D_o^2 - D_i^2}{D_i^2} \\times 100\\%$', 'Undisturbed sample needs $A_r \\le 10\\text{–}15\\%$'],
          ['Slope Stability (Taylor)', '$S_n = \\dfrac{c}{\\gamma H F_c}$', 'Infinite dry cohesionless: $FS = \\dfrac{\\tan\\phi}{\\tan\\beta}$'],
        ],
      },
    ],
  },

  'AE-9': {
    title: 'Fluid Mechanics',
    sections: [
      {
        heading: 'Properties, Statics & Kinematics',
        rows: [
          ['Newton’s Law of Viscosity', '$\\tau = \\mu\\dfrac{du}{dy}$', '$1\\text{ Poise} = 0.1\\text{ Pa}\\cdot\\text{s}$; $1\\text{ Stokes} = 10^{-4}\\text{ m}^2/\\text{s}$'],
          ['Capillary Rise / Pressure', '$h = \\dfrac{4\\sigma\\cos\\theta}{\\rho gd}$; Droplet $\\Delta p = \\dfrac{4\\sigma}{d}$', 'Soap bubble $\\Delta p = \\dfrac{8\\sigma}{d}$; Liquid jet $= \\dfrac{2\\sigma}{d}$'],
          ['Centre of Pressure', '$h^* = \\bar{h} + \\dfrac{I_G\\sin^2\\theta}{A\\bar{h}}$', 'Vertical rect from free surface: $h^* = \\frac{2}{3}d$'],
          ['Metacentric Height ($GM$)', '$GM = BM - BG,\\; BM = \\dfrac{I}{\\forall}$', 'Stable if $M$ is above $G$ ($GM > 0$)'],
          ['Continuity & Bernoulli', '$A_1 V_1 = A_2 V_2$; $\\dfrac{p}{\\gamma} + \\dfrac{V^2}{2g} + z = C$', 'Inviscid, incompressible, steady, along streamline'],
          ['Pitot / Venturimeter', 'Pitot: $V = C_v\\sqrt{2gh}$; Venturi $C_d \\approx 0.96\\text{–}0.98$', 'Orifice meter $C_d \\approx 0.62\\text{–}0.68$ (high head loss)'],
        ],
      },
      {
        heading: 'Laminar, Turbulent & Dimensionless Numbers',
        rows: [
          ['Hagen-Poiseuille (Laminar)', '$h_f = \\dfrac{32\\mu VL}{\\gamma D^2},\\; f = \\dfrac{64}{Re}$', 'Pipe laminar: $Re < 2000$; $u_{\\max} = 2V_{\\text{avg}}$'],
          ['Darcy-Weisbach Friction', '$h_f = \\dfrac{fLV^2}{2gD} = \\dfrac{4f\'LV^2}{2gD}$', 'Note $f = 4f\'$ (Darcy vs Fanning)!'],
          ['Water Hammer Velocity', '$C = \\sqrt{K/\\rho}$ (rigid pipe)', 'Sudden closure: $\\Delta p = \\rho V C$'],
          ['Key Dimensionless Nos.', '$Re = \\dfrac{\\rho VL}{\\mu},\\; Fr = \\dfrac{V}{\\sqrt{gL}},\\; We = \\dfrac{\\rho V^2L}{\\sigma}$', '$Ma = \\dfrac{V}{c}$; $Eu = \\dfrac{V}{\\sqrt{p/\\rho}}$'],
        ],
      },
    ],
  },

  'AE-10': {
    title: 'Hydraulics & Open Channel Flow',
    sections: [
      {
        heading: 'Open Channel, Jumps, Notches & Machines',
        rows: [
          ['Manning & Chezy', '$V = \\dfrac{1}{n} R^{2/3} S^{1/2}$; $V = C\\sqrt{RS}$', 'Hydraulic radius $R = A/P$; $C = \\dfrac{R^{1/6}}{n}$'],
          ['Most Efficient Rect.', '$b = 2y,\\; R = y/2$', 'Trapezoidal: half-hexagon ($\\theta = 60^\\circ$, side $= y/\\sqrt{3} \\times 2$)'],
          ['Critical Flow (Rect.)', '$y_c = \\left(\\dfrac{q^2}{g}\\right)^{1/3},\\; E_c = \\dfrac{3}{2}y_c$', 'Froude $Fr = 1$; Max $Q$ for fixed $E$'],
          ['Hydraulic Jump (Rect.)', '$\\dfrac{y_2}{y_1} = \\dfrac{1}{2}\\left(\\sqrt{1 + 8Fr_1^2} - 1\\right)$', 'Energy loss $\\Delta E = \\dfrac{(y_2 - y_1)^3}{4y_1 y_2}$'],
          ['Weirs / Notches', 'Rect: $Q \\propto H^{3/2}$; V-notch: $Q \\propto H^{5/2}$', '90° V-notch: $Q = \\frac{8}{15}C_d\\sqrt{2g} H^{5/2}$'],
          ['Specific Speed (Turbine)', '$N_s = \\dfrac{N\\sqrt{P}}{H^{5/4}}$', 'Pelton (high H): 10–35; Francis: 60–300; Kaplan: 300–1000'],
          ['Specific Speed (Pump)', '$N_s = \\dfrac{N\\sqrt{Q}}{H^{3/4}}$', 'Centrifugal pump NPSH prevents cavitation'],
        ],
      },
    ],
  },

  'AE-11': {
    title: 'Hydrology',
    sections: [
      {
        heading: 'Precipitation, Losses, Hydrographs & Floods',
        rows: [
          ['Optimum Rain Gauges', '$N = \\left(\\dfrac{C_v}{\\varepsilon}\\right)^2$', '$C_v = 100\\sigma/\\bar{P}$, $\\varepsilon$ = allowable % error'],
          ['Mean Rainfall Methods', 'Arithmetic, Thiessen polygon (weighted area), Isohyetal (most accurate)', 'Missing data: Normal ratio if diff $> 10\\%$'],
          ['Infiltration Indices', '$\\phi\\text{-index} \\ge W\\text{-index}$', '$W$-index averages over <strong>total</strong> storm duration'],
          ['Pan Evaporation', '$E_{\\text{lake}} = C_p \\times E_{\\text{pan}}$', 'ISI pan $C_p \\approx 0.80$; Class A pan $\\approx 0.70$'],
          ['Runoff & Rational Formula', '$Q_p = \\dfrac{1}{3.6} C\\, i\\, A$ ($\\text{m}^3/\\text{s}$)', '$i$ in mm/hr, $A$ in $\\text{km}^2$'],
          ['Unit Hydrograph (UH)', 'Direct runoff depth $= 1$ cm; linear & time-invariant', 'S-curve converts UH to any duration'],
          ['Return Period & Risk', '$P = 1/T;\\; \\text{Risk } R = 1 - (1 - P)^n$', 'Reliability $= (1 - P)^n$'],
          ['Muskingum Routing', '$S = K[xI + (1-x)O]$', '$x = 0$ reservoir; typical channel $0.1\\text{–}0.3$'],
        ],
      },
    ],
  },

  'AE-12': {
    title: 'Irrigation Engineering',
    sections: [
      {
        heading: 'Duty-Delta, Canals & Hydraulic Structures',
        rows: [
          ['Duty, Delta & Base Period', '$\\Delta = \\dfrac{8.64\\, B}{D}$ (m)', '$B$ in days, $D$ in ha/cumec (note $864\\,B/D$ in cm)'],
          ['Irrigation Efficiencies', '$\\eta_c = \\dfrac{W_f}{W_r},\\; \\eta_a = \\dfrac{W_s}{W_f},\\; \\eta_u = \\dfrac{W_u}{W_s}$', 'Overall $\\eta = \\eta_c \\times \\eta_a \\times \\eta_s$'],
          ['Wilting & Field Capacity', '$\\text{Depth} = \\dfrac{\\gamma_d \\cdot d}{\\gamma_w}(FC - PWP)$', 'Readily available moisture $= 70\\text{–}80\\%$ of available'],
          ['SAR (Sodium Hazard)', '$SAR = \\dfrac{Na^+}{\\sqrt{(Ca^{2+}+Mg^{2+})/2}}$ (meq/L)', 'Low $<10$, Med $10\\text{–}18$, High $18\\text{–}26$'],
          ['Lacey’s Regime Theory', '$f = 1.76\\sqrt{d_{mm}},\\; R = \\frac{5}{2}\\dfrac{V^2}{f},\\; P = 4.75\\sqrt{Q}$', '$S = \\dfrac{f^{5/3}}{3340\\,Q^{1/6}}$'],
          ['Kennedy’s Critical Vel.', '$V_0 = 0.55\\,m\\,D^{0.64}$', 'Assumes eddies rise from <strong>bed only</strong>'],
          ['Khosla Exit Gradient', '$G_E = \\dfrac{H}{d}\\dfrac{1}{\\pi\\sqrt{\\lambda}}$', 'Safety against piping; Bligh ignores path direction'],
          ['Gravity Dam (No Tension)', 'Resultant inside <strong>middle third</strong> ($e \\le B/6$)', 'Elementary profile: $B = \\dfrac{H}{\\sqrt{G - C}}$'],
        ],
      },
    ],
  },

  'AE-13': {
    title: 'Water & Waste Water Engineering',
    sections: [
      {
        heading: 'Drinking Water Standards (IS 10500) & Treatment',
        rows: [
          ['Key IS 10500 Limits', 'pH $6.5\\text{–}8.5$; Turbidity $1$ (5) NTU; TDS $500$ (2000) mg/L', 'Hardness $200$ (600); Chloride $250$ (1000); Fluoride $1.0$ (1.5)'],
          ['Nitrate & Iron', 'Nitrate $\\le 45$ mg/L (blue baby syndrome!)', 'Iron $\\le 0.3$ mg/L; Residual Cl $0.2$ mg/L'],
          ['Surface Overflow Rate', '$SOR = \\dfrac{Q}{B\\cdot L}$ (governs settling efficiency)', 'Detention time $t_d = V/Q$'],
          ['Filters (SSF vs RSF)', 'SSF rate $100\\text{–}200$ L/h/m²; RSF rate $3000\\text{–}6000$ L/h/m²', 'RSF needs backwash; SSF cleaned by scraping'],
          ['Disinfection & Breakpoint', 'Free Cl = HOCl + OCl⁻ (HOCl ~80× stronger!)', 'Higher at lower pH ($< 7.5$)'],
          ['Population Forecasting', 'Arithmetic (old city), Geometric (young/growing)', 'Logistic curve = S-shaped'],
        ],
      },
      {
        heading: 'Sewage, BOD & Biological Treatment',
        rows: [
          ['BOD Equation', '$BOD_t = L_0(1 - e^{-k_e t}) = L_0(1 - 10^{-k_D t})$', '$k_e = 2.303 k_D$; At $20^\\circ$C: $BOD_5 \\approx 68\\%\\, L_0$'],
          ['Temperature Correction', '$k_T = k_{20}(1.047)^{T - 20}$', 'Glucose ThOD $= 192\\text{ g }O_2/\\text{mol}$ (not 180 g!)'],
          ['COD vs BOD vs ThOD', '$\\text{ThOD} > \\text{COD} > \\text{BOD}_u > \\text{BOD}_5$', 'Non-biodegradable: $BOD/COD < 0.3$'],
          ['Activated Sludge (ASP)', '$F/M = \\dfrac{Q\\cdot S_0}{V\\cdot X}$, $SVI = \\dfrac{V_{30}}{MLSS}$', 'Good settling: $SVI = 50\\text{–}150$ mL/g'],
          ['Streeter-Phelps (DO Sag)', 'Reaeration vs deoxygenation; min DO = critical deficit', 'Self-purification factor $f = k_R / k_D$'],
          ['Key Environmental Acts', 'Water Act <strong>1974</strong>; Air Act <strong>1981</strong>; EPA <strong>1986</strong>', 'NGT Act <strong>2010</strong>; Wildlife Act <strong>1972</strong>'],
        ],
      },
    ],
  },

  'AE-14': {
    title: 'Air Pollution',
    sections: [
      {
        heading: 'Pollutants, Lapse Rates & Control Devices',
        rows: [
          ['Primary vs Secondary', 'Primary: $SO_2, NO_x, CO, PM$; Secondary: $O_3, PAN, H_2SO_4$', 'Photochemical smog = $NO_x + VOC + \\text{sunlight}$'],
          ['Lapse Rates', 'DALR $= 9.8^\\circ\\text{C/km}$; SALR $\\approx 6^\\circ\\text{C/km}$', 'ELR $>$ DALR: <strong>Unstable</strong> (Looping); ELR $<$ DALR: <strong>Stable</strong> (Fanning)'],
          ['Plume Shapes', 'Looping (super-adiabatic), Coning (neutral), Fanning (inversion)', 'Fumigating (inversion aloft — worst near ground!)'],
          ['Control Devices (PM)', 'Gravity ($>50\\mu$m), Cyclone ($10\\text{–}50\\mu$m), Bag filter/ESP ($<1\\mu$m)', 'ESP efficiency $\\eta = 1 - e^{-Aw/Q}$ (Deutsch-Anderson)'],
          ['Gaseous Control', 'Scrubber/Absorption, Adsorption (activated carbon), Incineration', 'Catalytic converter reduces $CO, HC, NO_x$'],
          ['NAAQS India (24 hr)', '$PM_{10}: 100$, $PM_{2.5}: 60$, $SO_2: 80$, $NO_2: 80\\;\\mu\\text{g/m}^3$', '$CO$ (8 hr): $2\\text{ mg/m}^3$; $O_3$ (8 hr): $100\\;\\mu\\text{g/m}^3$'],
          ['Gaussian Plume', '$C \\propto \\dfrac{Q}{u\\,\\sigma_y\\sigma_z}$', 'Effective height $H = h_s + \\Delta h$'],
        ],
      },
    ],
  },

  'AE-15': {
    title: 'Municipal Solid Wastes (SWM)',
    sections: [
      {
        heading: 'SWM Rules 2016, Disposal & Composting',
        rows: [
          ['Waste Hierarchy', 'Reduce → Reuse → Recycle → Recover → Landfill', '3-bin color: Green (wet), Blue (dry), Red (hazardous)'],
          ['Ideal C/N Ratio', 'Composting: <strong>$25\\text{–}30 : 1$</strong>; Optimal moisture <strong>$50\\text{–}60\\%$</strong>', 'Temp rises to $55\\text{–}65^\\circ$C (thermophilic)'],
          ['Anaerobic Digestion', 'Hydrolysis → Acidogenesis → Acetogenesis → Methanogenesis', 'Biogas: $55\\text{–}65\\%\\,CH_4 + 35\\text{–}45\\%\\,CO_2$'],
          ['Sanitary Landfill', 'Bottom liner: HDPE + compacted clay ($k \\le 10^{-7}$ cm/s)', 'Leachate collected & treated; daily soil cover 15 cm'],
          ['Incineration vs Pyrolysis', 'Incineration: excess $O_2$; Pyrolysis: <strong>no $O_2$</strong> (thermal)', 'Gasification: partial $O_2$ (produces syngas)'],
          ['Calorific Value', 'Dulong’s formula uses C, H, O, S mass fractions', 'Moisture reduces net heating value'],
        ],
      },
    ],
  },

  'AE-16': {
    title: 'Noise Pollution',
    sections: [
      {
        heading: 'Decibels, Addition & CPCB Limits',
        rows: [
          ['Sound Pressure Level', '$L_p = 20\\log_{10}\\left(\\dfrac{p}{p_0}\\right)$ dB ($p_0 = 20\\,\\mu$Pa)', 'Intensity: $L_I = 10\\log_{10}(I/I_0)$ ($I_0 = 10^{-12}\\text{ W/m}^2$)'],
          ['Adding Identical Sources', '2 equal sources $\\Rightarrow +3$ dB; 10 equal $\\Rightarrow +10$ dB', 'Point source drop: $-6$ dB per doubling of distance'],
          ['CPCB Limits (Day / Night)', 'Industrial: <strong>75/70</strong>; Commercial: <strong>65/55</strong> dB(A)', 'Residential: <strong>55/45</strong>; Silence zone: <strong>50/40</strong> dB(A)'],
          ['Day / Night Hours', 'Day: 6 AM – 10 PM; Night: 10 PM – 6 AM', 'A-weighting mimics human ear sensitivity'],
        ],
      },
    ],
  },

  'AE-17': {
    title: 'Transportation Infrastructure',
    sections: [
      {
        heading: 'Highway Geometric Design (IRC) & Railways',
        rows: [
          ['Stopping Sight Distance', '$SSD = 0.278\\,Vt + \\dfrac{V^2}{254(f \\pm n)}$', '$V$ in kmph, $t = 2.5$ s, $f \\approx 0.35\\text{–}0.40$'],
          ['Overtaking Sight Dist.', '$OSD = d_1 + d_2 + d_3$ ($t_r = 2$ s)', 'Intermediate SD $= 2 \\times SSD$'],
          ['Superelevation (IRC)', '$e + f = \\dfrac{V^2}{127R}$; Design $e = \\dfrac{V^2}{225R}$', 'Max $e$: Plain <strong>7%</strong>, Hill <strong>10%</strong>, Urban <strong>4%</strong>'],
          ['Transition Curve (Spiral)', '$L_s = \\max\\left(\\dfrac{V^3}{CR},\\; \\dfrac{eN(W+W_e)}{2},\\; \\dfrac{2.7V^2}{R}\\right)$', '$C = \\dfrac{80}{75+V}$ ($0.5 \\le C \\le 0.8$)'],
          ['Extra Widening', '$W_e = \\dfrac{nl^2}{2R} + \\dfrac{V}{9.5\\sqrt{R}}$', 'Mechanical + Psychological'],
          ['Vertical Summit Curve', 'Ideal shape: <strong>square parabola</strong> (constant rate of change)', 'Valley curve: <strong>cubic parabola</strong> (comfort + headlight)'],
          ['Railway Gauges (India)', 'BG: <strong>1.676 m</strong>; MG: <strong>1.000 m</strong>; NG: <strong>0.762 / 0.610 m</strong>', 'Cant: $e = \\dfrac{GV^2}{127R}$; Max cant BG $= 165$ mm'],
        ],
      },
    ],
  },

  'AE-18': {
    title: 'Highway Pavements',
    sections: [
      {
        heading: 'Flexible vs Rigid Pavements & Tests',
        rows: [
          ['CBR Design Method', 'Load ratio at <strong>2.5 mm</strong> (70 kg/cm²) or <strong>5.0 mm</strong> (105 kg/cm²)', 'Usually 2.5 mm value governs'],
          ['ESAL (4th Power Law)', '$VDF = \\left(\\dfrac{W}{W_s}\\right)^4$', 'Standard axle load $= 80\\text{ kN}$ (8.16 tonnes)'],
          ['Westergaard Stresses', 'Wheel load: Edge $>$ Corner $>$ Interior', 'Day warp: +ve (bottom tension); Night: top tension'],
          ['Aggregate Tests (Limits)', 'Los Angeles abrasion $\\le 30\\%$; Impact $\\le 30\\%$ (wear)', 'Flakiness + Elongation $\\le 30\\%$; Water abs $\\le 2\\%$'],
          ['Bitumen Tests', 'Penetration (hardness), Ductility ($\\ge 75$ cm), Softening (Ring & Ball)', 'Flash/Fire point safety; Marshall stability (mix design)'],
          ['Pavement Joints (Rigid)', 'Expansion (temp rise), Contraction (shrinkage/dowel/tie)', 'Tie bars across <strong>longitudinal</strong>; Dowel bars across <strong>transverse</strong>'],
        ],
      },
    ],
  },

  'AE-19': {
    title: 'Traffic Engineering',
    sections: [
      {
        heading: 'Traffic Flow, Capacity & Signals',
        rows: [
          ['Fundamental Relation', '$q = k \\cdot v$', '$q$ (veh/hr), $k$ (veh/km), $v$ (kmph)'],
          ['Greenshields Max Flow', '$q_{\\max} = \\dfrac{v_f\\,k_j}{4}$', 'Occurs at $v = v_f/2$ and $k = k_j/2$'],
          ['Webster Signal Cycle', '$C_0 = \\dfrac{1.5L + 5}{1 - Y}$', '$L$ = total lost time, $Y = \\sum (q_i/s_i)$'],
          ['85th Percentile Speed', 'Used as <strong>safe speed limit</strong>', '98th percentile = geometric design; 15th = min speed'],
          ['PCU Values (Urban IRC)', 'Car = 1.0; Cycle = 0.5; Truck/Bus = 3.0; Auto = 1.0–1.2', 'Peak Hour Factor $PHF = \\dfrac{V}{4\\cdot V_{15}}$'],
          ['Stop / Go Signs', 'STOP: <strong>Octagon</strong> (red); GIVE WAY: <strong>Inverted triangle</strong>', 'Regulatory = Circle; Warning = Triangle; Info = Rect'],
        ],
      },
    ],
  },

  'AE-20': {
    title: 'Surveying',
    sections: [
      {
        heading: 'Chain, Tape, Compass & Traverse Corrections',
        rows: [
          ['Wrong Chain Length', '$L_{\\text{true}} = \\left(\\dfrac{l\'}{l}\\right) L_{\\text{meas}}$', 'Area $\\times (l\'/l)^2$; Volume $\\times (l\'/l)^3$'],
          ['Tape Corrections', 'Temp: $L\\alpha(T-T_0)$; Pull: $\\dfrac{(P-P_0)L}{AE}$; Sag: $-\\dfrac{W^2L}{24P^2}$', 'Slope: $-\\dfrac{h^2}{2L}$ (always <strong>negative</strong>)'],
          ['Magnetic Bearing', '$TB = MB + E$ (East +ve), $MB - W$ (West −ve)', 'Check local attraction: $|FB - BB| = 180^\\circ$'],
          ['Bowditch vs Transit Rule', 'Bowditch: linear & angular equal ($\\propto l$)', 'Transit: angular more precise ($\\propto |\\Delta L|$ or $|\\Delta D|$)'],
          ['Sum of Interior Angles', '$(2n - 4) \\times 90^\\circ$', 'Exterior angles $= (2n + 4) \\times 90^\\circ$'],
        ],
      },
      {
        heading: 'Levelling, Curves, Tacheometry & Photogrammetry',
        rows: [
          ['Curvature & Refraction', '$C_c = -0.0785\\,d^2$; $C_r = +0.0112\\,d^2$', 'Combined: <strong>$C = -0.0673\\,d^2$ m</strong> ($d$ in km!)'],
          ['Distance to Horizon', '$d = 3.855\\sqrt{h}$ km', '$h$ in metres'],
          ['Simple Circular Curve', 'Tangent $T = R\\tan(\\Delta/2)$; Length $L = \\dfrac{\\pi R\\Delta}{180}$', 'Degree (30 m): $D = \\dfrac{1718.9}{R}$ (20 m: $1146/R$)'],
          ['Stadia Tacheometry', '$D = k s\\cos^2\\theta + c\\cos\\theta$', 'Standard anallatic lens: $k = 100,\\; c = 0$'],
          ['Contour Characteristics', 'Closely spaced = steep; V-point uphill = valley', 'Closed loop with higher inside = hill; lower = pond'],
          ['Photogrammetry Scale', '$S = \\dfrac{f}{H - h}$; Relief disp. $d = \\dfrac{rh}{H}$', 'Overlap: Longitudinal <strong>60%</strong>, Side <strong>30%</strong>'],
        ],
      },
    ],
  },
};
