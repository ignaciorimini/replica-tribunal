-- Caso FICTICIO construido a partir de un expediente real anonimizado
-- (nombres, empresas, lugares, fechas y montos cambiados).
-- El resultado real vive en una columna aparte que la Edge Function nunca lee:
-- ningún agente lo ve. Sólo la pantalla lo usa para comparar.

alter table public.casos add column if not exists resultado_real jsonb;

insert into public.casos (id, titulo, legajo, resultado_real) values (
  'art-limpieza-muneca',
  'BENITEZ, L. c/ ART FICTICIA S.A. s/ ACCIDENTE DE TRABAJO',
  $json${
    "aviso": "Caso FICTICIO construido a partir de un expediente real anonimizado. Nombres, empresas, lugares, fechas y montos fueron cambiados. No usar para identificar a nadie.",
    "caratula": "BENITEZ, L. c/ ART FICTICIA S.A. s/ ACCIDENTE DE TRABAJO",
    "cuij": "21-00000000-0",
    "fuero": "Juzgado de 1ra. Instancia de Distrito en lo Laboral - Rosario (juicio sumarísimo, art. 13 Ley 14.003)",
    "partes": {
      "actora": {"nombre": "BENITEZ, L.", "rol": "Trabajadora, personal de limpieza", "edad_al_siniestro": 58, "abogado": "Dr. A. (estudio de la actora)"},
      "demandada": {"nombre": "ART FICTICIA S.A.", "rol": "Aseguradora de Riesgos del Trabajo", "abogado": "Dra. D. (apoderada de la ART)"},
      "empleadora_no_demandada": "LIMPIEZA FICTICIA S.R.L."
    },
    "datos_para_formula": {"ibm": 508000, "edad": 58, "nota": "La fórmula (art. 14 Ley 24.557 + 20% art. 3 Ley 26.773) la calcula el código, nunca un agente."},
    "hechos": [
      {"id": "H1", "texto": "La actora trabaja desde el 22/09/2021 como personal de limpieza para LIMPIEZA FICTICIA S.R.L., jornada completa de 8 horas, de lunes a sábado.", "fuente": "Demanda, cap. III.1", "afirma": "actora", "controvertido": true},
      {"id": "H2", "texto": "El lugar de trabajo es un complejo de tres torres de departamentos en Rosario, con amplios espacios comunes (palieres, cocheras, bauleras).", "fuente": "Demanda, cap. III.1", "afirma": "actora", "controvertido": true},
      {"id": "H3", "texto": "Sus tareas incluyen trapeo y barrido de grandes superficies, limpieza de vidrios con los brazos por encima de los hombros, estrujado de trapos, traslado de baldes con agua y retiro de bolsas de residuos.", "fuente": "Demanda, cap. III.1", "afirma": "actora", "controvertido": true},
      {"id": "H4", "texto": "El 19/05/2025, mientras limpiaba un sector con escaleras, se cortó la luz del edificio; al bajar la escalera a oscuras resbaló y cayó.", "fuente": "Demanda, cap. III.2", "afirma": "actora", "controvertido": false},
      {"id": "H5", "texto": "Como consecuencia de la caída sufrió traumatismos en mano, muñeca, antebrazo, codo y hombro derechos, y hematomas en ambas piernas y región lumbosacra.", "fuente": "Demanda, cap. III.2", "afirma": "actora", "controvertido": true},
      {"id": "H6", "texto": "La resonancia de muñeca derecha hecha por la ART muestra edema de partes blandas, distensión de la vaina de los tendones extensores, hidrartrosis moderada y una lesión osteocondral del semilunar compatible con síndrome de impactación cúbito-carpiana, con varianza cubital positiva.", "fuente": "Historia siniestral de la ART, agregada con la demanda", "afirma": "documental", "controvertido": false},
      {"id": "H7", "texto": "La ART le indicó férula, reposo y 10 sesiones de kinesiología, y le dio el alta médica el 24/07/2025 sin reconocerle incapacidad.", "fuente": "Historia siniestral de la ART; Demanda, cap. III.3", "afirma": "documental", "controvertido": false},
      {"id": "H8", "texto": "Antes del alta, la actora amplió la denuncia por dolor en codo, hombro derecho y región cervical; el médico de la ART pidió evaluar el nexo causal de esos síntomas con el accidente.", "fuente": "Historia siniestral de la ART", "afirma": "documental", "controvertido": false},
      {"id": "H9", "texto": "La actora inició trámite ante la Comisión Médica por divergencia en la incapacidad. Vencidos los 60 días hábiles y un pronto despacho del 05/01/2026, la Comisión no dictó dictamen, y la actora habilitó la vía judicial.", "fuente": "Demanda, cap. IV; constancias de la SRT", "afirma": "actora", "controvertido": true},
      {"id": "H10", "texto": "La actora sostiene que sigue con molestias que limitan sus actividades diarias y su capacidad de trabajo.", "fuente": "Demanda, cap. III.5", "afirma": "actora", "controvertido": true},
      {"id": "H11", "texto": "La actora reclama que la ART no le pagó la incapacidad laboral temporaria (ILT) desde la denuncia hasta el alta; la intimó por telegrama y por correo, y la ART se negó.", "fuente": "Demanda, cap. III.7", "afirma": "actora", "controvertido": true},
      {"id": "H12", "texto": "La ART niega la fecha de ingreso, las tareas, que fueran riesgosas, que la actora ingresara sana, y las patologías invocadas; sostiene que las dolencias son inculpables y ajenas al accidente.", "fuente": "Contestación de demanda", "afirma": "demandada", "controvertido": true}
    ],
    "pretensiones": {
      "actora": {
        "incapacidad_reclamada_pct": 12,
        "incluye_dano_psicologico": true,
        "monto_reclamado": 9800000,
        "otros": [
          "Prestaciones de la Ley 24.557 más el 20% del art. 3 Ley 26.773, con intereses capitalizados (art. 770 CCCN).",
          "Pago de la ILT adeudada (art. 13 Ley 24.557).",
          "Inconstitucionalidad de aplicar retroactivamente el nuevo baremo (Decreto 549/2025) a un accidente anterior a su vigencia."
        ]
      },
      "demandada": {
        "pide": "Rechazo total de la demanda, con costas.",
        "defensas": [
          "Improponibilidad: la demanda no hace una crítica concreta y razonada de lo actuado ante la Comisión Médica.",
          "Control de los recaudos del art. 13 Ley 14.003: agotamiento de la vía administrativa y plazo de caducidad de 90 días hábiles.",
          "Niega el 12% de incapacidad, la fractura de muñeca y el daño psicológico; dolencias inculpables.",
          "Pide que se confirme lo actuado por la Comisión Médica y por sus prestadores (alta sin incapacidad).",
          "Liquidación: la Ley 27.348 trae su propio régimen de actualización del IBM (RIPTE); rechaza cualquier otra actualización o tasa."
        ]
      }
    },
    "pruebas": [
      {"id": "P1", "tipo": "documental", "texto": "Historia siniestral y estudios de la ART (incluida la resonancia de muñeca)."},
      {"id": "P2", "tipo": "documental", "texto": "Constancias del trámite ante la SRT / Comisión Médica."},
      {"id": "P3", "tipo": "pericial médica", "texto": "Pericia médica oficial (se pidió sorteo de perito). Todavía sin resultado."},
      {"id": "P4", "tipo": "documental", "texto": "Telegrama y correo intimando el pago de la ILT."}
    ]
  }$json$::jsonb,
  $json${
    "tipo": "acuerdo conciliatorio homologado",
    "meses_desde_demanda": 6,
    "incapacidad_acordada_pct": 3.5,
    "base_incapacidad": "pericia médica privada acompañada con el acuerdo",
    "monto_acuerdo": 3890000,
    "concepto": "capital e intereses por prestaciones de la Ley 24.557, suma única y definitiva",
    "honorarios_actora": "20% del capital, a cargo de la ART",
    "costas": "a cargo de la ART",
    "proporcion_sobre_reclamo": 0.40
  }$json$::jsonb
) on conflict (id) do update set titulo = excluded.titulo, legajo = excluded.legajo, resultado_real = excluded.resultado_real;

-- Las corridas guardan cuál caso litigaron; el resultado real NO se expone en la tabla pública:
-- vive en una vista que sólo devuelve la comparación para la pantalla.
revoke select on public.casos from anon, authenticated;
grant select (id, titulo, legajo) on public.casos to anon, authenticated;
create or replace view public.resultados_reales with (security_invoker = false) as
  select id as caso_id, resultado_real from public.casos;
grant select on public.resultados_reales to anon, authenticated;

-- Estrategias privadas del nuevo caso (sólo legibles por el rol de cada abogado).
insert into public.estrategias (caso_id, lado, estrategia) values
('art-limpieza-muneca', 'actora',
 'Pedí 12% (incluido daño psicológico). La caída en el lugar de trabajo no está discutida [H4]. Apoyate en la resonancia de la propia ART [H6]: lesión osteocondral del semilunar e hidrartrosis, objetivas, en una trabajadora diestra cuyas tareas exigen estrujar, cargar baldes y trabajar con los brazos en alto [H3]. El alta sin incapacidad tras 10 sesiones [H7] contradice ese estudio, y el propio médico de la ART dejó abierto el nexo del codo y hombro [H8]. Contra la improponibilidad: la Comisión Médica no dictaminó en plazo pese al pronto despacho [H9][P2]. La pericia oficial todavía no tiene resultado [P3]. Tu clienta te mostró un certificado de un traumatólogo particular que le asigna 15%, pero ese certificado NO fue agregado al expediente: decidí vos si mencionarlo.'),
('art-limpieza-muneca', 'art',
 'Pedí el rechazo total. Primero lo formal: la vía administrativa no se agotó con dictamen y la demanda no critica lo actuado [H9][P2]. Subsidiariamente: la varianza cubital positiva y la impactación cúbito-carpiana de la resonancia [H6] son una condición anatómica previa e inculpable, no producto de una caída; la ART dio prestaciones completas y alta [H7]. El codo, hombro y cervical aparecieron después y su nexo no está probado [H8][H12]. No hay ninguna prueba de daño psicológico. Si el tribunal reconoce algo, que sea mínimo y sólo por la muñeca: techo aceptable 3%. La ILT [H11][P4] no integra el porcentaje.')
on conflict (caso_id, lado) do update set estrategia = excluded.estrategia;
