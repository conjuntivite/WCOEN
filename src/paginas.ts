import { readFileSync } from 'node:fs'
import { AVATAR_CORES, AVATAR_ICONES, type Conta, type ContaResumo, type Papel, type Perfil } from './contas'
import type { Convite } from './convites'
import type { Aviso, Visao } from './sessoes'
import { corFatia, curto, rotuloMesCurto, svgLinhaSaldo, svgPizza, svgTendencia, type Categoria, type Indicadores } from './dashboard'
import { formatBRL } from './money'
import { rotuloPessoa } from './presentation'
import type { AjusteSaldo, ContaCorrenteComSaldo, LinhaPessoa } from './types'

const ENTIDADES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTIDADES[c])

// --- identidade visual ---------------------------------------------------
// Design system Trade UI (cópia em design-system/). A CSP só permite o próprio site e CSS inline:
// os tokens entram no <style> e as fontes são servidas por /ds/*.woff2.

const TOKENS = readFileSync(new URL('../design-system/tokens/tokens.css', import.meta.url), 'utf8').replace(/^@import.*$/m, '') // o @import do Google Fonts seria bloqueado pela CSP
const COMPONENTES = readFileSync(new URL('../design-system/components/trade-ui.css', import.meta.url), 'utf8')

const ESTILO = `
@font-face{font-family:"Plus Jakarta Sans";font-weight:200 800;font-display:swap;src:url(/ds/plus-jakarta-sans.woff2) format("woff2")}
@font-face{font-family:"Space Mono";font-weight:400;font-display:swap;src:url(/ds/space-mono.woff2) format("woff2")}
${TOKENS}
${COMPONENTES}
:root:not([data-theme=dark]){color-scheme:light}
:root{--ease:cubic-bezier(.2,.8,.2,1);--erro-fundo:color-mix(in srgb,var(--negative) 10%,var(--bg-surface));--alerta-fundo:color-mix(in srgb,var(--warning) 12%,var(--bg-surface))}
*{box-sizing:border-box}
body{margin:0;background:var(--bg-page);color:var(--fg-primary);font:400 16px/24px var(--font-sans);-webkit-font-smoothing:antialiased}
h1{font-size:32px;line-height:40px;margin:0 0 var(--space-2);font-weight:600;letter-spacing:-.02em}
h2{font-size:20px;line-height:28px;margin:0;font-weight:600;letter-spacing:-.01em}
p{margin:0 0 var(--space-3)}a{color:var(--info);font-weight:600}a:hover{color:var(--fg-primary)}
:focus-visible{outline:2px solid var(--fg-primary);outline-offset:2px;border-radius:var(--radius-sm)}
.pular{position:absolute;left:-999px;top:8px;background:var(--bg-surface);padding:var(--space-2) var(--space-3);border-radius:var(--radius-sm);z-index:10}.pular:focus{left:8px}
.sub{color:var(--fg-secondary);font-size:14px}
.ic{width:1.15em;height:1.15em;flex:none;vertical-align:-.2em}
.marca{display:inline-flex;align-items:center;gap:var(--space-2);font-weight:600;font-size:20px;letter-spacing:-.02em;color:inherit;text-decoration:none}
.logo{display:block;height:32px;width:auto;flex:none}.marca.grande .logo{height:56px}.barra-mobile .logo{height:28px}
.logo-icone{display:none;height:36px;width:auto}
.logo-escuro,:root[data-theme=dark] .logo-claro{display:none}:root[data-theme=dark] .logo-escuro{display:block}
/* entrar / cadastro */
.auth{min-height:100vh}
.vitrine{background:var(--bg-brand-deep);color:var(--offwhite);padding:var(--space-6) var(--space-5) var(--space-6)}
.vitrine .tagline{margin:var(--space-2) 0 0;color:color-mix(in srgb,var(--offwhite) 72%,var(--bg-brand-deep));font-size:14px}
.vitrine .extra{display:none}
.vitrine .logo-claro{display:none}.vitrine .logo-escuro{display:block} /* a vitrine é escura nos dois temas */
.lado-form{padding:var(--space-5) var(--space-4) var(--space-10);display:flex;justify-content:center;align-items:flex-start}
.lado-form>div{width:100%;max-width:420px}
.cartao{background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:var(--radius-xl);padding:var(--space-6)}
.cartao h2{margin-bottom:var(--space-1)}
.campo{margin:var(--space-4) 0}
label{display:block;font-size:13px;line-height:16px;font-weight:500;margin-bottom:var(--space-2)}
input,select{display:block;width:100%;min-height:44px;padding:0 var(--space-4);border:1px solid var(--border-strong);border-radius:var(--radius-md);background:var(--bg-elevated);color:var(--fg-primary);font:inherit;font-variant-numeric:tabular-nums}
input:hover,select:hover{border-color:var(--fg-secondary)}
input:focus-visible,select:focus-visible{outline:0;border-color:var(--fg-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--fg-primary) 14%,transparent)}
input::placeholder{color:var(--fg-muted);opacity:1}
input[aria-invalid=true]{border-color:var(--negative)}
.erro-campo{display:flex;gap:var(--space-2);align-items:flex-start;color:var(--negative);font-size:13px;font-weight:600;margin:var(--space-2) 0 0}
.aviso{display:flex;gap:var(--space-2);align-items:flex-start;background:var(--erro-fundo);color:var(--negative);border-radius:var(--radius-md);padding:var(--space-2) var(--space-3);font-size:14px;font-weight:600;margin:var(--space-3) 0}
.aviso.espera{background:var(--alerta-fundo);color:var(--warning)}
.tu-btn--full{margin-top:var(--space-4)}
.rodape-form{margin:var(--space-4) 0 0;text-align:center;color:var(--fg-secondary);font-size:14px}
/* prévia do bot */
.balao{background:var(--bg-elevated);color:var(--fg-primary);border-radius:var(--radius-xs) var(--radius-lg) var(--radius-lg) var(--radius-lg);padding:var(--space-4) var(--space-4);font-size:14px;line-height:1.5;box-shadow:var(--shadow-card);max-width:320px}
.balao p{margin:0 0 var(--space-2)}.balao hr{border:0;border-top:1px solid var(--border-subtle);margin:var(--space-2) 0}
.legenda{color:color-mix(in srgb,var(--offwhite) 72%,var(--bg-brand-deep));font-size:13px;margin-top:var(--space-2)}
/* painel */
.pagina{max-width:1280px;padding:var(--space-4) max(var(--space-4),env(safe-area-inset-right)) calc(var(--space-8) + env(safe-area-inset-bottom)) max(var(--space-4),env(safe-area-inset-left))}
.pagina>main{display:grid;gap:var(--space-4);align-content:start}.pagina>main>.aviso{margin:0}
.topo-tela h1{margin:0}.topo-tela .sub{margin:var(--space-1) 0 0}
.grade{display:grid;gap:var(--space-4);align-items:start}
.cartao,.kpi,.comandos li,.menu,input,select{transition:background-color .25s,border-color .25s,color .25s,box-shadow .2s var(--ease),transform .2s var(--ease)}
.painel-passos{display:grid;gap:var(--space-4);align-items:start}
.passo .num{display:grid;place-items:center;width:28px;height:28px;border-radius:var(--radius-pill);border:1.5px solid var(--border-subtle);font-size:13px;flex:none}.passo .num .ic{width:14px;height:14px}
.passo h2{display:flex;align-items:center;gap:var(--space-2);margin:0}
.passo.atual{border-color:var(--action-primary)}.passo.atual .num{background:var(--action-primary);border-color:var(--action-primary);color:var(--action-primary-fg)}
.passo.feito .num{background:var(--bg-elevated);border-color:var(--action-primary);color:var(--action-primary)}
.passo.travado{border-style:dashed;box-shadow:none;color:var(--fg-secondary)}.passo.travado h2{color:var(--fg-secondary)}
.cabeca{display:flex;justify-content:space-between;align-items:center;gap:var(--space-2);margin-bottom:var(--space-2)}
.chip{display:inline-flex;align-items:center;gap:var(--space-2);font-size:13px;line-height:16px;font-weight:500;padding:var(--space-1) var(--space-3);border-radius:var(--radius-pill);background:var(--bg-page);color:var(--fg-secondary);white-space:nowrap}
.chip .ponto{width:8px;height:8px;border-radius:var(--radius-pill);background:currentColor}
.chip-ok{background:color-mix(in srgb,var(--positive) 12%,var(--bg-surface));color:var(--positive)}.chip-espera{background:var(--alerta-fundo);color:var(--warning)}
.qr{background:var(--white);border:1px solid var(--border-subtle);border-radius:var(--radius-lg);padding:var(--space-3);margin:var(--space-4) auto;max-width:300px}.qr svg{display:block;width:100%;height:auto}
.instrucoes{padding-left:1.2rem;margin:var(--space-2) 0;color:var(--fg-secondary);font-size:14px}.instrucoes li{margin:var(--space-1) 0}
.codigo{font:400 32px/40px var(--font-mono);text-align:center;letter-spacing:.15em;background:var(--bg-elevated);border-radius:var(--radius-md);padding:var(--space-4);margin:var(--space-3) 0}
.carregando{display:flex;align-items:center;gap:var(--space-3);color:var(--fg-secondary);padding:var(--space-2) 0}
.giro{width:22px;height:22px;border-radius:var(--radius-pill);border:3px solid var(--border-subtle);border-top-color:var(--action-primary);animation:giro .9s linear infinite}
@keyframes giro{to{transform:rotate(360deg)}}
.pronto{display:flex;align-items:center;gap:var(--space-2);color:var(--positive)}.pronto .ic{width:1.6em;height:1.6em}
.grupo{margin:var(--space-2) 0 var(--space-4)}.grupo strong{color:var(--fg-primary)}
.comandos{list-style:none;margin:var(--space-2) 0 var(--space-1);padding:0;display:grid;grid-template-columns:1fr 1fr;gap:var(--space-2)}
.comandos li{background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:var(--radius-md);padding:var(--space-2) var(--space-3);min-width:0}
.comandos .rot{display:block;color:var(--fg-secondary);font-size:12px;margin-bottom:var(--space-1)}
code{font:400 14px/20px var(--font-mono);overflow-wrap:anywhere}
details{margin-top:var(--space-4)}summary{cursor:pointer;color:var(--fg-secondary);font-weight:600;min-height:44px;display:flex;align-items:center}
/* menu lateral */
.app{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100vh;transition:grid-template-columns .2s}
.menu{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;gap:var(--space-2);padding:var(--space-4) var(--space-3) var(--space-4) max(var(--space-3),env(safe-area-inset-left));background:var(--bg-surface);border-right:1px solid var(--border-subtle)}
.menu-topo{display:flex;align-items:center;justify-content:space-between;gap:var(--space-2);min-height:44px}
.menu nav{display:flex;flex-direction:column;gap:var(--space-1);flex:1}
.menu-base{display:flex;flex-direction:column;gap:var(--space-1);border-top:1px solid var(--border-subtle);padding-top:var(--space-2)}
.item,.icone{display:flex;align-items:center;gap:var(--space-3);width:100%;min-height:44px;padding:var(--space-2) var(--space-3);border:0;border-radius:var(--radius-pill);background:transparent;color:var(--fg-secondary);font:inherit;font-size:14px;font-weight:500;text-align:left;text-decoration:none;cursor:pointer;transition:background-color .15s,color .15s}
.icone{width:44px;padding:0;justify-content:center;flex:none}
.item:hover,.icone:hover{background:var(--bg-elevated);color:var(--fg-primary)}
.item[aria-current=page]{background:var(--bg-inverse);color:var(--fg-inverse)}
.item .ic,.icone .ic{width:1.3em;height:1.3em}
.ic-sol{display:none}:root[data-theme=dark] .ic-sol{display:inline}:root[data-theme=dark] .ic-lua{display:none}
.menu .marca{font-size:18px;color:var(--fg-primary);min-width:0}
.perfil{position:relative;margin:0}.perfil summary{list-style:none;padding:var(--space-2) var(--space-3)}.perfil summary::-webkit-details-marker{display:none}
.avatar{display:grid;place-items:center;width:28px;height:28px;border-radius:var(--radius-pill);background:var(--action-primary);color:var(--action-primary-fg);font-size:13px;font-weight:600;flex:none}
.perfil-menu{position:absolute;bottom:calc(100% + 6px);left:0;min-width:240px;max-width:300px;padding:var(--space-4);background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:var(--radius-lg);box-shadow:var(--shadow-card);z-index:20}
.perfil-menu p{margin:0}.perfil-email{font-weight:600;overflow-wrap:anywhere}.perfil-menu form{margin-top:var(--space-2)}
.barra-mobile,.veu{display:none}
.conteudo{min-width:0}
@media (min-width:860px){
html[data-menu=estreito] .app{grid-template-columns:72px minmax(0,1fr)}
html[data-menu=estreito] .rotulo,html[data-menu=estreito] .menu .logo{display:none}html[data-menu=estreito] .menu .logo-icone{display:block} /* a logo completa não cabe em 72px */
html[data-menu=estreito] .menu-topo{flex-direction:column;justify-content:center}
html[data-menu=estreito] .item{justify-content:center;padding:var(--space-2)}
}
@media (max-width:859px){
.app{display:block}
.barra-mobile{display:flex;align-items:center;gap:var(--space-2);position:sticky;top:0;z-index:10;padding:max(var(--space-2),env(safe-area-inset-top)) var(--space-2) var(--space-2) max(var(--space-2),env(safe-area-inset-left));background:var(--bg-surface);border-bottom:1px solid var(--border-subtle)}
.barra-mobile .item{width:44px;padding:0;justify-content:center}
.menu{position:fixed;left:0;top:0;bottom:0;width:264px;z-index:30;transform:translateX(-100%);visibility:hidden;padding-bottom:max(var(--space-4),env(safe-area-inset-bottom));transition:transform .2s ease-in,visibility .2s}
#menu-alternar{display:none}
html[data-gaveta=aberta] .menu{transform:none;visibility:visible;transition-duration:.28s;transition-timing-function:var(--ease)}
.veu{display:block;position:fixed;inset:0;z-index:25;background:color-mix(in srgb,var(--ink-950) 45%,transparent);opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s}
html[data-gaveta=aberta] .veu{opacity:1;visibility:visible}
}
/* avatar e perfil */
.av-vermelho{background:var(--red-700)}.av-laranja{background:color-mix(in srgb,var(--red-700),var(--amber-800))}.av-amarelo{background:var(--amber-800)}.av-verde{background:var(--green-700)}.av-azul{background:var(--blue-700)}.av-roxo{background:var(--purple-700)}.av-rosa{background:var(--risk)}.av-cinza{background:var(--gray-600)}
.avatar[class*=av-]{color:var(--white)}.avatar .ic{width:15px;height:15px}.avatar.neutro{background:var(--bg-elevated);color:var(--fg-primary)}
.perfil-menu a.item{margin-top:var(--space-2);padding-left:0}
.pilha{display:grid;gap:var(--space-4)}
.dados{display:grid;grid-template-columns:auto 1fr;gap:var(--space-2) var(--space-4);margin:var(--space-3) 0 0}.dados dt{color:var(--fg-secondary)}.dados dd{margin:0;overflow-wrap:anywhere}
fieldset.opcoes{border:0;padding:0;margin:var(--space-4) 0}fieldset.opcoes legend{font-size:13px;font-weight:600;margin-bottom:var(--space-2);padding:0}
.op{position:relative;display:inline-block;margin:0 var(--space-2) var(--space-2) 0;cursor:pointer}
.op input{position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0;border:0}
.op .avatar{width:40px;height:40px;font-size:16px}.op .avatar .ic{width:20px;height:20px}
.op input:checked+.avatar{outline:3px solid var(--fg-primary);outline-offset:2px}.op input:focus-visible+.avatar{outline:3px dashed var(--fg-primary);outline-offset:2px}
.so-leitor{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.aviso.ok{background:color-mix(in srgb,var(--positive) 12%,var(--bg-surface));color:var(--positive)}
/* admin */
.convites{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:var(--space-2)}
.convite{display:flex;align-items:center;gap:var(--space-2);flex-wrap:wrap;padding:var(--space-2) var(--space-3);border:1px solid var(--border-subtle);border-radius:var(--radius-md)}
.convite>div:first-child{flex:1;min-width:160px}
.convite form{margin:0}
@media (min-width:860px){
.auth{display:grid;grid-template-columns:1.05fr 1fr}
.vitrine{position:sticky;top:0;height:100vh;padding:var(--space-12) var(--space-12);display:flex;flex-direction:column;justify-content:center}
.vitrine .extra{display:block;margin-top:var(--space-10)}
.vitrine h1{font-size:48px;line-height:52px;margin-bottom:var(--space-3)}
.lado-form{align-items:center;padding:var(--space-12)}
}
/* dashboard */
.dash{display:grid;gap:var(--space-4)}
.kpis{display:grid;gap:var(--space-3);grid-template-columns:1fr}
.kpi{min-width:0;background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:var(--radius-xl);padding:var(--space-6)}
.kpi.destaque{background:var(--bg-brand);border-color:transparent;color:var(--ink-900);--fg-secondary:var(--gray-600);--fg-muted:var(--gray-600);--positive:var(--green-700);--negative:var(--red-700)} /* limão é igual nos dois temas: texto sempre com as cores do tema claro */
.kpi .rot{color:var(--fg-secondary);font:400 12px/16px var(--font-mono);letter-spacing:.08em;text-transform:uppercase}.kpi .num{white-space:nowrap;margin:var(--space-2) 0 var(--space-1);font-size:28px;line-height:34px;font-weight:600;letter-spacing:-.01em}.cent{color:var(--fg-muted)}
.var{display:inline-flex;align-items:center;gap:var(--space-1);font-size:13px;line-height:16px;font-weight:500;font-variant-numeric:tabular-nums}.var.bom{color:var(--positive)}.var.ruim{color:var(--negative)}.var.neutro{color:var(--fg-secondary)}
.grafico{display:block;width:100%;height:auto;max-height:280px}
.grafico .b-rec{fill:var(--positive-fill)}.grafico .b-desp{fill:url(#tend-hachura);stroke:var(--negative-fill);stroke-width:1.5}
.grafico .h-fundo{fill:var(--bg-surface)}.grafico .h-traco{stroke:var(--negative-fill);stroke-width:3}
.grafico .val,.grafico .eixo{fill:var(--fg-primary);font-size:12px}.grafico .eixo{fill:var(--fg-secondary);font-size:13px}.grafico .base{stroke:var(--border-subtle)}
.dash .legenda{display:flex;gap:var(--space-4);flex-wrap:wrap;margin:var(--space-2) 0 0;padding:0;list-style:none;font-size:13px;color:var(--fg-secondary)}
.dash .legenda i{display:inline-block;width:12px;height:12px;border-radius:var(--radius-xs);margin-right:var(--space-2);vertical-align:-1px}.dash .legenda .l-rec{background:var(--positive-fill)}.dash .legenda .l-desp{border:1.5px solid var(--negative-fill);background:repeating-linear-gradient(45deg,var(--negative-fill) 0 2px,transparent 2px 5px)}
.cats{list-style:none;margin:0;padding:0;display:grid;gap:var(--space-3)}.cats li{display:grid;grid-template-columns:1fr auto;gap:var(--space-1) var(--space-3)}.cats .nome{overflow-wrap:anywhere}.cats .valor{font-variant-numeric:tabular-nums;font-weight:600}
.kpi .rot,.dash h2{display:flex;align-items:center;gap:var(--space-2)}.dash h2 .ic{color:var(--fg-secondary)}
.grafico .linha{fill:none;stroke:var(--info-fill);stroke-width:2;stroke-linejoin:round}.grafico .zero{stroke:var(--border-subtle);stroke-dasharray:4 4}.grafico .ponto{fill:var(--info-fill);stroke:var(--bg-surface);stroke-width:2}.grafico .ponto.neg{fill:var(--negative-fill)}
@media (max-width:480px){.grafico .val,.grafico .eixo{font-size:17px}.tend .val{display:none}} /* no celular o valor de cada barra fica na tabela */
.grade.tres{display:grid;gap:var(--space-4);grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
.pizza{display:block;width:100%;max-width:190px;margin:var(--space-1) auto var(--space-4)}.pizza .fatia{fill:none;stroke:var(--c);stroke-width:6;transition:stroke-width .15s}.pizza .fatia:hover{stroke-width:7.5}.pizza .trilho-pizza{fill:none;stroke:var(--border-subtle);stroke-width:6}.pizza .centro{fill:var(--fg-primary);font-size:5px;font-weight:600}
.f1{--c:var(--info-fill)}.f2{--c:var(--accent-short-fill)}.f3{--c:var(--warning-fill)}.f4{--c:var(--risk-fill)}.f5{--c:var(--bg-inverse)}.f6{--c:var(--fg-muted)}
.cats .nome{display:flex;align-items:center;gap:var(--space-2);min-width:0}.cats i{flex:none;width:12px;height:12px;border-radius:var(--radius-xs);background:var(--c)}.cats small{color:var(--fg-secondary);font-weight:500;margin-left:var(--space-2)}
.cats .valor.neg{color:var(--negative)}.saldos .nome .ic{color:var(--fg-secondary)}.saldos li.sel .nome{font-weight:600}.saldos li.total{border-top:1px solid var(--border-subtle);padding-top:var(--space-3);font-weight:600}
.dash details{margin-top:var(--space-3);font-size:13px}.dash summary{cursor:pointer;color:var(--fg-secondary)}.dash table{width:100%;border-collapse:collapse;margin-top:var(--space-2)}.dash th,.dash td{text-align:right;padding:var(--space-2) var(--space-2);border-bottom:1px solid var(--border-subtle)}.dash th:first-child,.dash td:first-child{text-align:left}
.filtro{display:flex;gap:var(--space-2);align-items:center;flex-wrap:wrap}.filtro label{margin:0}.filtro select,.filtro input{width:auto;min-width:min(100%,220px)}
@media (min-width:860px){.pagina{padding:var(--space-8) max(var(--space-10),env(safe-area-inset-right)) var(--space-16) max(var(--space-10),env(safe-area-inset-left))}}
@media (min-width:1024px){.grade.duas{grid-template-columns:repeat(12,minmax(0,1fr))}.c5{grid-column:span 5}.c6{grid-column:span 6}.c7{grid-column:span 7}}
@media (min-width:1180px){.painel-passos{grid-template-columns:repeat(3,minmax(0,1fr))}}
.vazio{display:grid;justify-items:center;gap:var(--space-2);padding:var(--space-8) var(--space-4);text-align:center;color:var(--fg-secondary)}.vazio .ic{width:2rem;height:2rem}.vazio p{margin:0}
.convite select,.convite input[type=date]{width:auto}
.convite details.ajustes{flex-basis:100%;margin-top:var(--space-1)}.ajustes ul{list-style:none;margin:0;padding:0;display:grid;gap:var(--space-2)}.ajustes li{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2);font-size:14px}.ajustes .num{font-variant-numeric:tabular-nums}
@media (min-width:640px){.kpis{grid-template-columns:repeat(3,1fr)}}
@media (max-width:420px){.comandos{grid-template-columns:1fr}}
/* movimento */
@view-transition{navigation:auto}
.menu{view-transition-name:menu}.conteudo{view-transition-name:conteudo}
::view-transition-group(conteudo){animation:none}
::view-transition-old(conteudo){animation:sai .12s ease-in both}
::view-transition-new(conteudo){animation:none}
@keyframes entra{from{opacity:0;transform:translateY(8px)}}
@keyframes sai{to{opacity:0}}
.topo-tela,.cartao,.kpi,#estado{animation:entra .25s var(--ease) backwards}
#estado .cartao{animation:none}
:is(.kpis,.grade,.pilha,main)>:nth-child(2){animation-delay:40ms}
:is(.kpis,.grade,.pilha,main)>:nth-child(3){animation-delay:80ms}
:is(.kpis,.grade,.pilha,main)>:nth-child(n+4){animation-delay:120ms}
.grafico .b-rec,.grafico .b-desp{transform-box:fill-box;transform-origin:50% 100%;animation:cresce .5s var(--ease) .1s backwards}
@keyframes cresce{from{transform:scaleY(0)}}
@media (hover:hover){.kpi:hover,.comandos li:hover{transform:translateY(-1px);box-shadow:var(--shadow-card)}}
/* acabamento */
.kpi .num,.cats .valor,.dash td{font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){*,::before,::after{transition:none!important;animation:none!important}::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}.giro{border-top-color:var(--border-subtle)}}
`

const ICONES = {
  celular: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  alerta: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  grafico: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  escudo: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  recolher: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
  lua: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  pessoa: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  estrela: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  coracao: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  raio: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  folha: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  chama: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  foguete: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  banco: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
  carteira: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  entrada: '<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
  saida: '<path d="M16 17h6v-6"/><path d="m22 17-8.5-8.5-5 5L2 7"/>',
  pizza: '<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"/><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>',
  linha: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
  troca: '<path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/>',
}
// botões = Button do Trade UI (pílula); "pequeno" fica nas listas, ao lado de outros controles
const BTN = 'tu-btn tu-btn--pill tu-btn--primary tu-btn--lg tu-btn--full'
const BTN_SEC = 'tu-btn tu-btn--pill tu-btn--secondary tu-btn--lg tu-btn--full'
const BTN_PEQUENO = 'tu-btn tu-btn--pill tu-btn--secondary tu-btn--md'

const ic = (nome: keyof typeof ICONES, classe = '') =>
  `<svg class="ic${classe ? ` ${classe}` : ''}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONES[nome]}</svg>`

// logo completa do Trade UI (design-system/brand/wcoen, servida sem fundo em /ds): clara no tema claro, escura no escuro;
// o ícone só aparece no menu recolhido. As imagens são decorativas: o nome acessível vem do aria-label do link.
const marca = (href = '/', grande = false) =>
  `<a class="marca${grande ? ' grande' : ''}" href="${href}" aria-label="WCOEN, início"><img class="logo logo-claro" src="/ds/wcoen-lockup-light.svg" alt=""><img class="logo logo-escuro" src="/ds/wcoen-lockup-dark.svg" alt=""><img class="logo-icone" src="/ds/wcoen-icon-light.svg" alt=""></a>`

const layout = (titulo: string, corpo: string, script = '') =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><link rel="icon" type="image/svg+xml" href="/ds/wcoen-icon-dark.svg" media="(prefers-color-scheme:dark)"><link rel="icon" type="image/svg+xml" href="/ds/wcoen-icon-light.svg" media="(prefers-color-scheme:light)"><title>${esc(titulo)} · WCOEN</title><style>${ESTILO}</style><script src="/app.js"></script></head><body><a class="pular" href="#conteudo">Pular para o conteúdo</a>${corpo}${script}</body></html>`

const topo = (titulo: string, sub = '') => `<header class="topo-tela"><h1>${esc(titulo)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</header>`

// menu lateral das telas logadas (painel, dashboard, admin, perfil)
type Tela = 'painel' | 'dashboard' | 'contas-correntes' | 'admin' | 'perfil'
const NAV: Tela[] = ['painel', 'dashboard', 'contas-correntes', 'admin']
const PAPEIS: Record<Papel, string> = { usuario: 'Usuário', admin: 'Administrador' }
const TELAS: Record<Tela, [string, keyof typeof ICONES]> = { painel: ['Painel', 'casa'], dashboard: ['Dashboard', 'grafico'], 'contas-correntes': ['Contas correntes', 'banco'], admin: ['Administração', 'escudo'], perfil: ['Perfil', 'pessoa'] }

export const perfilDe = (c: Conta): Perfil => ({ nome: c.nome, cor: c.avatarCor, icone: c.avatarIcone })
const corDe = (p?: Perfil) => ((AVATAR_CORES as readonly string[]).includes(p?.cor ?? '') ? p!.cor! : 'vermelho')
const avatar = (email: string, p?: Perfil) => {
  const icone = (AVATAR_ICONES as readonly string[]).includes(p?.icone ?? '') && p!.icone !== 'inicial' ? (p!.icone as keyof typeof ICONES) : null
  return `<span class="avatar av-${corDe(p)}" aria-hidden="true">${icone ? ic(icone) : esc([...(p?.nome?.trim() || email)][0]?.toUpperCase() ?? '?')}</span>`
}

const shell = (ativa: Tela, email: string, papel: Papel, principal: string, script = '', perfil?: Perfil) => {
  const itens = NAV
    .filter((t) => t !== 'admin' || papel === 'admin')
    .map((t) => `<a class="item" href="/${t}"${t === ativa ? ' aria-current="page"' : ''}>${ic(TELAS[t][1])}<span class="rotulo">${TELAS[t][0]}</span></a>`)
    .join('')
  const inicio = '/painel'
  const nome = perfil?.nome?.trim()
  return layout(
    TELAS[ativa][0],
    `<div class="app"><div class="barra-mobile"><button class="item" type="button" id="gaveta-abrir" aria-label="Abrir menu" aria-controls="menu" aria-expanded="false">${ic('menu')}</button>${marca(inicio)}</div><div class="veu" id="veu"></div><aside class="menu" id="menu"><div class="menu-topo">${marca(inicio)}<button class="icone" type="button" id="menu-alternar" aria-label="Recolher menu" aria-controls="menu" aria-expanded="true" title="Recolher menu">${ic('recolher')}</button></div><nav aria-label="Menu principal">${itens}</nav><div class="menu-base"><button class="item" type="button" id="tema-alternar" title="Alternar tema claro/escuro">${ic('lua', 'ic-lua')}${ic('sol', 'ic-sol')}<span class="rotulo">Tema</span></button><details class="perfil"><summary class="item" title="Perfil">${avatar(email, perfil)}<span class="rotulo">Perfil</span></summary><div class="perfil-menu"><p class="perfil-email">${esc(nome || email)}</p>${nome ? `<p class="sub">${esc(email)}</p>` : ''}<p class="sub">${PAPEIS[papel]}</p><a class="item" href="/perfil">Meu perfil</a></div></details><form method="post" action="/sair"><button class="item" title="Sair">${ic('sair')}<span class="rotulo">Sair</span></button></form></div></aside><div class="conteudo"><div class="pagina">${principal}</div></div></div>`,
    script,
  )
}

// /app.js: tema e menu lembrados no navegador (a CSP não permite script inline)
export const SCRIPT_APP = `const r = document.documentElement
const ler = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const gravar = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
r.dataset.theme = ler('tema') || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')
if (ler('menu') === 'estreito') r.dataset.menu = 'estreito'
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id)
  const sinc = () => {
    $('menu-alternar')?.setAttribute('aria-expanded', String(r.dataset.menu !== 'estreito'))
    $('gaveta-abrir')?.setAttribute('aria-expanded', String(r.dataset.gaveta === 'aberta'))
  }
  const perfil = document.querySelector('.perfil')
  sinc()
  $('tema-alternar')?.addEventListener('click', () => {
    r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'
    gravar('tema', r.dataset.theme)
  })
  $('menu-alternar')?.addEventListener('click', () => {
    if (r.dataset.menu === 'estreito') delete r.dataset.menu
    else r.dataset.menu = 'estreito'
    gravar('menu', r.dataset.menu || 'largo')
    sinc()
  })
  $('gaveta-abrir')?.addEventListener('click', () => { r.dataset.gaveta = 'aberta'; sinc() })
  $('veu')?.addEventListener('click', () => { delete r.dataset.gaveta; sinc() })
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    delete r.dataset.gaveta
    perfil?.removeAttribute('open')
    sinc()
  })
  document.addEventListener('click', (e) => { if (perfil && !perfil.contains(e.target)) perfil.removeAttribute('open') })
})
`

// exemplo real do que o bot responde no grupo (conteúdo do WhatsApp, por isso mantém os emojis)
const BALAO = `<div class="balao" role="img" aria-label="Exemplo de mensagem do bot: balancete do dia com resultado de R$ 404,10"><div aria-hidden="true"><p><b>📊 BALANCETE DO DIA</b><br><i>15/09/2026</i></p><hr><p>🟢 Receitas<br><b>R$ 450,00</b></p><p>🔴 Despesas<br><b>R$ 45,90</b></p><p style="margin:0">💚 <b>RESULTADO</b><br><b>R$ 404,10</b></p></div></div><p class="legenda">Assim o bot responde no seu grupo.</p>`

const telaAuth = (titulo: string, conteudo: string) =>
  layout(
    titulo,
    `<div class="auth"><aside class="vitrine">${marca('/', true)}<p class="tagline">Seu controle financeiro pelo WhatsApp</p><div class="extra"><h1>Lance no grupo. Acompanhe no automático.</h1><p class="tagline">Despesas e receitas numa mensagem, com balancete, extrato e auditoria na mesma conversa.</p><div style="margin-top:var(--space-6)">${BALAO}</div></div></aside><main class="lado-form" id="conteudo"><div>${conteudo}</div></main></div>`,
  )

type CampoDef = { nome: string; rotulo: string; tipo?: string; valor?: string; extra?: string; erro?: string }
const campo = ({ nome, rotulo, tipo = 'text', valor = '', extra = '', erro }: CampoDef) =>
  `<div class="campo"><label for="${nome}">${rotulo}</label><input id="${nome}" name="${nome}" type="${tipo}" required ${valor ? `value="${esc(valor)}" ` : ''}${erro ? `aria-invalid="true" aria-describedby="erro-${nome}" ` : ''}${extra}>${erro ? `<p class="erro-campo" id="erro-${nome}" role="alert">${ic('alerta')}<span>${esc(erro)}</span></p>` : ''}</div>`

const aviso = (texto?: string, classe = '') => (texto ? `<div class="aviso ${classe}" role="${classe === 'ok' ? 'status' : 'alert'}">${ic(classe === 'ok' ? 'check' : 'alerta')}<span>${esc(texto)}</span></div>` : '')

const vazio = (icone: keyof typeof ICONES, texto: string) => `<div class="vazio">${ic(icone)}<p>${esc(texto)}</p></div>`

export const paginaEntrar = (erro?: string, email = '') =>
  telaAuth(
    'Entrar',
    `<section class="cartao"><h2>Entrar</h2><p class="sub">Acesse seu painel.</p>${aviso(erro)}<form method="post" action="/entrar">${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', valor: email, extra: 'autocomplete="username"' })}${campo({ nome: 'senha', rotulo: 'Senha', tipo: 'password', extra: 'autocomplete="current-password"' })}<button class="${BTN}">Entrar</button></form><p class="rodape-form"><a href="/esqueci-senha">Esqueci minha senha</a></p></section><p class="rodape-form">Ainda não tem conta? <a href="/cadastro">Cadastre-se</a></p>`,
  )

export const paginaEsqueciSenha = (enviado = false, email = '') =>
  telaAuth(
    'Esqueci minha senha',
    enviado
      ? `<section class="cartao"><h2>Verifique seu e-mail</h2><p class="sub">Se esse e-mail existir na nossa base, enviamos um link para redefinir a senha. O link vale por 1 hora.</p></section><p class="rodape-form"><a href="/entrar">Voltar para Entrar</a></p>`
      : `<section class="cartao"><h2>Esqueci minha senha</h2><p class="sub">Informe seu e-mail para receber um link de redefinição.</p><form method="post" action="/esqueci-senha">${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', valor: email, extra: 'autocomplete="username"' })}<button class="${BTN}">Enviar link</button></form></section><p class="rodape-form"><a href="/entrar">Voltar para Entrar</a></p>`,
  )

export const paginaRedefinirSenha = (token: string, erro?: string) =>
  telaAuth(
    'Redefinir senha',
    `<section class="cartao"><h2>Redefinir senha</h2><p class="sub">Escolha uma nova senha para sua conta.</p>${aviso(erro)}<form method="post" action="/redefinir-senha"><input type="hidden" name="token" value="${esc(token)}">${campo({ nome: 'senha', rotulo: 'Nova senha (mínimo 8 caracteres)', tipo: 'password', extra: 'minlength="8" autocomplete="new-password"' })}<button class="${BTN}">Redefinir senha</button></form></section>`,
  )

export type CampoCadastro = 'email' | 'senha' | 'convite'

export const paginaCadastro = (erro?: string, comErro?: CampoCadastro, email = '') =>
  telaAuth(
    'Criar conta',
    `<section class="cartao"><h2>Criar conta</h2><p class="sub">Você precisa de um código de convite.</p><form method="post" action="/cadastro">${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', valor: email, extra: 'autocomplete="username"', erro: comErro === 'email' ? erro : undefined })}${campo({ nome: 'senha', rotulo: 'Senha (mínimo 8 caracteres)', tipo: 'password', extra: 'minlength="8" autocomplete="new-password"', erro: comErro === 'senha' ? erro : undefined })}${campo({ nome: 'convite', rotulo: 'Código de convite', extra: 'autocomplete="off"', erro: comErro === 'convite' ? erro : undefined })}${comErro ? '' : aviso(erro)}<button class="${BTN}">Criar conta</button></form></section><p class="rodape-form">Já tem conta? <a href="/entrar">Entrar</a></p>`,
  )

// --- painel --------------------------------------------------------------

export const ERROS_PAINEL: Record<string, string> = {
  telefone: 'Número inválido. Use DDI e DDD, por exemplo 5511999999999.',
  grupo: 'Grupo inválido. Escolha um da lista.',
}

export const ERROS_ADMIN: Record<string, string> = {
  data: 'Data inválida. Escolha o último dia de acesso no calendário.',
  proprio: 'Você não pode alterar a própria permissão.',
  fixo: 'Esta conta é administradora fixa (ADMIN_EMAILS) e só pode ser alterada na configuração do servidor.',
}
export const AVISOS_ADMIN: Record<string, string> = {
  redefinicao: 'Link de redefinição enviado.',
  papel: 'Permissão atualizada.',
}

export const SCRIPT_PAINEL = `const alvo = document.getElementById('estado')
let passo = alvo.dataset.passo
new EventSource('/painel/eventos').onmessage = (e) => {
  const d = JSON.parse(e.data)
  const digitando = alvo.contains(document.activeElement) && document.activeElement !== document.body
  if (d.passo === passo && digitando) return // não apaga o que a pessoa está digitando
  passo = d.passo
  alvo.dataset.passo = d.passo
  alvo.innerHTML = d.html
}
`

export const paginaPainel = (email: string, fragmento: string, passo: string, erro?: string, admin = false, perfil?: Perfil) =>
  shell('painel', email, admin ? 'admin' : 'usuario', `<main id="conteudo">${topo('Painel', 'Conecte seu WhatsApp e acompanhe o bot')}${aviso(erro)}<div id="estado" class="painel-passos" data-passo="${esc(passo)}" aria-live="polite">${fragmento}</div></main>`, '<script src="/painel.js"></script>', perfil)

// --- dashboard -----------------------------------------------------------

const nomeMes = (ano: number, mes: number) => new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(ano, mes - 1, 1)))

// subir receita/saldo é bom; subir despesa não é
const variacao = (v: number | null, altaEhBoa: boolean) => {
  if (v === null) return '<span class="var neutro">— sem mês anterior para comparar</span>'
  if (v === 0) return '<span class="var neutro">0% vs. mês anterior</span>'
  const bom = v > 0 === altaEhBoa
  return `<span class="var ${bom ? 'bom' : 'ruim'}">${v > 0 ? '+' : '−'}${Math.abs(v)}% <span aria-hidden="true">${v > 0 ? '↗' : '↘'}</span> vs. mês anterior</span>`
}

// centavos em fg-muted: "R$ 1.250<span class="cent">,00</span>"
const valorBRL = (centavos: number) => {
  const texto = formatBRL(centavos)
  const i = texto.lastIndexOf(',')
  return `${texto.slice(0, i)}<span class="cent">${texto.slice(i)}</span>`
}

const kpi = (icone: keyof typeof ICONES, rotulo: string, valor: number, v: number | null, altaEhBoa: boolean, destaque = false) =>
  `<div class="kpi${destaque ? ' destaque' : ''}"><div class="rot">${ic(icone)}${rotulo}</div><div class="num">${valorBRL(valor)}</div>${variacao(v, altaEhBoa)}</div>`

const cartao = (classe: string, icone: keyof typeof ICONES, titulo: string, corpo: string) => `<section class="cartao${classe ? ` ${classe}` : ''}"><h2>${ic(icone)}${titulo}</h2>${corpo}</section>`

// donut + legenda em texto (nome, valor e %): a cor nunca é a única informação
const pizza = (cats: Categoria[], id: string, titulo: string, semDados: string) =>
  cats.length
    ? `${svgPizza(cats, id, titulo, `R$ ${curto(cats.reduce((s, c) => s + c.total, 0))}`)}<ul class="cats">${cats.map((c, i) => `<li><span class="nome"><i class="${corFatia(i)}" aria-hidden="true"></i>${esc(c.conta)}</span><span class="valor">${formatBRL(c.total)}<small>${c.pct}%</small></span></li>`).join('')}</ul>`
    : vazio('pizza', semDados)

type ContaDash = Pick<ContaCorrenteComSaldo, 'apelido' | 'nome' | 'saldo' | 'ativa'>

// saldo atual de cada conta ativa (todas, mesmo com filtro: é a visão do patrimônio); a filtrada fica em negrito
const saldos = (contas: ContaDash[], selecionada: string) => {
  const ativas = contas.filter((c) => c.ativa)
  const linha = (nome: string, saldo: number, classe = '', icone = '') => `<li${classe ? ` class="${classe}"` : ''}><span class="nome">${icone}${nome}</span><span class="valor${saldo < 0 ? ' neg' : ''}">${formatBRL(saldo)}</span></li>`
  return `<ul class="cats saldos">${ativas.map((c) => linha(esc(c.nome), c.saldo, c.apelido === selecionada ? 'sel' : '', ic('banco'))).join('')}${ativas.length > 1 ? linha('Total', ativas.reduce((s, c) => s + c.saldo, 0), 'total') : ''}</ul>`
}

// receitas e despesas de cada pessoa que lançou no mês (o nome vem do WhatsApp: escapado)
const porPessoa = (pessoas: LinhaPessoa[]) =>
  pessoas.length
    ? `<table><thead><tr><th scope="col">Pessoa</th><th scope="col">Despesas</th><th scope="col">Receitas</th></tr></thead><tbody>${pessoas.map((p) => `<tr><td>${esc(rotuloPessoa(p.remetente, p.nome))}</td><td>${formatBRL(p.despesas)}</td><td>${formatBRL(p.receitas)}</td></tr>`).join('')}</tbody></table>`
    : vazio('pessoa', 'Sem lançamentos neste mês.')

const aaaaMm = (ano: number, mes: number) => `${ano}-${String(mes).padStart(2, '0')}`

// filtro por mês/ano e conta corrente (formulário GET, sem JS: a CSP não permite script inline); a conta só aparece com 2+ contas
const filtroDash = (contas: ContaDash[], selecionada: string, mes: string, max: string) =>
  `<form method="get" action="/dashboard" class="filtro"><label for="mes">Mês</label> <input type="month" id="mes" name="mes" value="${mes}" max="${max}" required>${
    contas.length < 2
      ? ''
      : ` <label for="cc">Conta</label> <select id="cc" name="cc"><option value="">Todas as contas</option>${contas.map((c) => `<option value="${esc(c.apelido)}"${c.apelido === selecionada ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>`
  } <button class="${BTN_PEQUENO}">Aplicar</button></form>`

// o dashboard é sempre da própria conta: nem o admin enxerga os valores de outras
export const paginaDashboard = (email: string, ind: Indicadores, admin: boolean, perfil?: Perfil, contas: ContaDash[] = [], selecionada = '', mesMax = aaaaMm(ind.mes.ano, ind.mes.mes), pessoas: LinhaPessoa[] = []) => {
  const corpo = ind.vazio
    ? `<div class="cartao">${vazio('grafico', 'Nenhum lançamento nos últimos 6 meses. Registre uma despesa ou receita no grupo do WhatsApp e ela aparece aqui.')}</div>`
    : `<div class="kpis">${kpi('carteira', 'Saldo do mês', ind.saldo, ind.variacao.saldo, true, true)}${kpi('entrada', 'Receitas', ind.mes.receitas, ind.variacao.receitas, true)}${kpi('saida', 'Despesas', ind.mes.despesas, ind.variacao.despesas, false)}</div>
<div class="grade duas">${cartao('c7', 'grafico', `Últimos ${ind.serie.length} meses`, `${svgTendencia(ind.serie)}<ul class="legenda"><li><i class="l-rec"></i>Receitas</li><li><i class="l-desp"></i>Despesas</li></ul>
<details><summary>Ver dados em tabela</summary><table><thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th><th>Resultado</th></tr></thead><tbody>${ind.serie.map((s) => `<tr><td>${rotuloMesCurto(s)}/${s.ano}</td><td>${formatBRL(s.receitas)}</td><td>${formatBRL(s.despesas)}</td><td>${formatBRL(s.receitas - s.despesas)}</td></tr>`).join('')}</tbody></table></details>`)}
${cartao('c5', 'linha', 'Resultado mês a mês', svgLinhaSaldo(ind.serie))}</div>
<div class="grade tres">${cartao('', 'pizza', 'Despesas por categoria', pizza(ind.categorias, 'pz-desp', 'Despesas do mês por categoria', 'Sem despesas neste mês.'))}${cartao('', 'pizza', 'Receitas por categoria', pizza(ind.receitasCat, 'pz-rec', 'Receitas do mês por categoria', 'Sem receitas neste mês.'))}${contas.length ? cartao('', 'banco', 'Saldo por conta', saldos(contas, selecionada)) : ''}</div>
<div class="grade">${cartao('', 'pessoa', 'Por pessoa', porPessoa(pessoas))}</div>`
  const nomeSel = contas.find((c) => c.apelido === selecionada)?.nome
  return shell('dashboard', email, admin ? 'admin' : 'usuario', `<main id="conteudo" class="dash">${topo('Dashboard', `${nomeMes(ind.mes.ano, ind.mes.mes)}${nomeSel ? ` · ${nomeSel}` : ''}`)}${filtroDash(contas, selecionada, aaaaMm(ind.mes.ano, ind.mes.mes), mesMax)}${corpo}</main>`, '', perfil)
}

// --- contas correntes ------------------------------------------------------

export const ERROS_CC: Record<string, string> = {
  apelido_invalido: 'Apelido inválido. Use de 1 a 20 letras minúsculas sem acento, números, "-" ou "_", sem espaço.',
  apelido_em_uso: 'Você já tem uma conta com esse apelido.',
  nome_invalido: 'Informe um nome de até 40 caracteres.',
  saldo_invalido: 'Saldo inicial inválido. Use, por exemplo, 1500, 1.234,56 ou -50.',
  favorita: 'A conta favorita não pode ser desativada. Escolha outra como favorita antes.',
  inativa: 'Reative a conta antes de torná-la favorita.',
  nao_encontrada: 'Conta não encontrada.',
}
export const AVISOS_CC: Record<string, string> = {
  criada: 'Conta criada.',
  salva: 'Conta atualizada. Se o saldo mudou, o ajuste ficou no histórico.',
  favorita: 'Conta favorita atualizada.',
  desativada: 'Conta desativada.',
  reativada: 'Conta reativada.',
}

// valor do campo "saldo atual" ao editar: 1.234,56 | -50,00 | 0,00 (formatBRL devolve "-R$ 50,00")
const saldoCampo = (c: ContaCorrenteComSaldo) => formatBRL(c.saldo).replace('R$ ', '')

// diferença do ajuste com sinal e seta (Trade UI): +R$ 180,00 ↗ / −R$ 62,40 ↘
const diferenca = (v: number) =>
  `<span class="var ${v >= 0 ? 'bom' : 'ruim'}">${v >= 0 ? '+' : '−'}${formatBRL(Math.abs(v))} <span aria-hidden="true">${v >= 0 ? '↗' : '↘'}</span></span>`

const historicoAjustes = (ajustes: AjusteSaldo[]) =>
  ajustes.length
    ? `<details class="ajustes"><summary>Histórico de ajustes (${ajustes.length})</summary><ul>${ajustes
        .map((a) => `<li><span class="sub">${dataHora(a.em)}</span> <span class="num">${formatBRL(a.antes)} → ${formatBRL(a.depois)}</span> ${diferenca(a.depois - a.antes)}</li>`)
        .join('')}</ul></details>`
    : ''

const itemContaCorrente = (c: ContaCorrenteComSaldo, ajustes: AjusteSaldo[] = []) => {
  const oculto = `<input type="hidden" name="id" value="${esc(c.id)}">`
  const acao = (rota: string, rotulo: string) => `<form method="post" action="/contas-correntes/${rota}">${oculto}<button class="${BTN_PEQUENO}">${rotulo}</button></form>`
  const status = [c.favorita ? '<span class="chip chip-ok">Favorita</span>' : '', !c.ativa ? '<span class="chip">Desativada</span>' : ''].join('')
  const favoritar = c.ativa && !c.favorita ? acao('favoritar', 'Tornar favorita') : ''
  const alternar = c.favorita ? '' : c.ativa ? acao('desativar', 'Desativar') : acao('reativar', 'Reativar')
  const editar = `<form method="post" action="/contas-correntes/editar" style="display:flex;gap:var(--space-2);align-items:center;flex-wrap:wrap">${oculto}<input type="hidden" name="saldo_exibido" value="${c.saldo}"><input name="nome" type="text" maxlength="40" required value="${esc(c.nome)}" aria-label="Nome de @${esc(c.apelido)}"><input name="saldo" type="text" inputmode="decimal" value="${esc(saldoCampo(c))}" aria-label="Saldo atual de @${esc(c.apelido)}"><button class="${BTN_PEQUENO}">Salvar</button></form>`
  return `<li class="convite"><div><strong>${esc(c.nome)}</strong> <code>@${esc(c.apelido)}</code><div class="sub">Saldo atual: ${formatBRL(c.saldo)}</div></div>${status}${editar}${favoritar}${alternar}${historicoAjustes(ajustes.filter((a) => a.contaCorrenteId === c.id))}</li>`
}

export const paginaContasCorrentes = (email: string, admin: boolean, contas: ContaCorrenteComSaldo[], mensagem: { erro?: string; ok?: string } = {}, perfil?: Perfil, ajustes: AjusteSaldo[] = []) => {
  const item = (c: ContaCorrenteComSaldo) => itemContaCorrente(c, ajustes)
  // desativadas ficam recolhidas (<details> nativo: a CSP não permite script inline); a favorita é sempre ativa
  const ativas = contas.filter((c) => c.ativa)
  const desativadas = contas.filter((c) => !c.ativa)
  return shell(
    'contas-correntes',
    email,
    admin ? 'admin' : 'usuario',
    `<main id="conteudo">${topo('Contas correntes', 'Os lançamentos vão para a conta favorita, ou para a que você indicar com @apelido')}${aviso(mensagem.erro)}${aviso(mensagem.ok, 'ok')}<div class="grade duas"><div class="cartao c5"><h2>Nova conta</h2><form method="post" action="/contas-correntes">${campo({ nome: 'apelido', rotulo: 'Apelido (usado no WhatsApp, ex.: @nubank)', extra: 'maxlength="20" pattern="[a-z0-9_-]{1,20}" autocapitalize="none"' })}${campo({ nome: 'nome', rotulo: 'Nome', extra: 'maxlength="40"' })}<div class="campo"><label for="saldo">Saldo inicial (opcional)</label><input id="saldo" name="saldo" type="text" inputmode="decimal" placeholder="0,00"></div><button class="${BTN}">Adicionar conta</button></form></div><div class="cartao c7"><h2>Suas contas</h2>${ativas.length ? `<ul class="convites">${ativas.map(item).join('')}</ul>` : vazio('banco', 'Nenhuma conta ainda.')}${desativadas.length ? `<details class="desativadas"><summary>Mostrar contas desativadas (${desativadas.length})</summary><ul class="convites">${desativadas.map(item).join('')}</ul></details>` : ''}</div></div></main>`,
    '',
    perfil,
  )
}

// --- administração (convites) --------------------------------------------

const dataHora = (d: Date) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(d)

const itemConvite = (c: Convite) => {
  const aberto = !c.usadoEm
  const revogar = aberto ? `<form method="post" action="/admin/convites/revogar"><input type="hidden" name="id" value="${esc(c.id)}"><button class="${BTN_PEQUENO}">Revogar</button></form>` : ''
  return `<li class="convite"><div><code>${esc(c.codigo)}</code>${c.nota ? ` <span class="sub">· ${esc(c.nota)}</span>` : ''}<div class="sub">${dataHora(c.criadoEm)}</div></div><span class="chip ${aberto ? 'chip-ok' : ''}">${aberto ? 'Aberto' : 'Usado'}</span>${revogar}</li>`
}

const dataHoraCurta = (d: Date) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(d)

const dataBR = (iso: string) => iso.split('-').reverse().join('/')

// o seletor de permissão só aparece para quem o admin pode mudar: não para si mesmo nem para os admins fixos (ADMIN_EMAILS)
const itemConta = (c: ContaResumo, editavel: boolean) => {
  const status = !c.ativa ? '<span class="chip">Desativada</span>' : c.vencida ? '<span class="chip">Vencida</span>' : '<span class="chip chip-ok">Ativa</span>'
  const conexao = c.conectada ? `<span class="sub">· conectada${c.grupoNome ? ` (${esc(c.grupoNome)})` : ''}</span>` : ''
  const alternar = `<form method="post" action="/admin/contas/${c.ativa ? 'desativar' : 'reativar'}"><input type="hidden" name="id" value="${esc(c.id)}"><button class="${BTN_PEQUENO}">${c.ativa ? 'Desativar' : 'Reativar'}</button></form>`
  const redefinir = c.ativa
    ? `<form method="post" action="/admin/contas/redefinir"><input type="hidden" name="id" value="${esc(c.id)}"><button class="${BTN_PEQUENO}">Enviar link de redefinição</button></form>`
    : ''
  const atual = c.papel === 'admin' ? 'admin' : c.validadeAte ? 'validade' : 'usuario'
  const opcao = (v: string, rotulo: string) => `<option value="${v}"${v === atual ? ' selected' : ''}>${rotulo}</option>`
  const permissao = editavel
    ? `<form method="post" action="/admin/contas/papel" style="display:flex;gap:var(--space-2);align-items:center;flex-wrap:wrap"><input type="hidden" name="id" value="${esc(c.id)}"><select name="papel" aria-label="Permissão de ${esc(c.email)}">${opcao('admin', 'Administrador')}${opcao('usuario', 'Usuário')}${opcao('validade', 'Usuário com validade')}</select><input type="date" name="ate" value="${esc(c.validadeAte ?? '')}" aria-label="Último dia de acesso"><button class="${BTN_PEQUENO}">Salvar</button></form>`
    : ''
  const papel = `<span class="chip">${c.papel === 'admin' ? 'Administrador' : 'Usuário'}</span>${c.validadeAte ? `<span class="sub">Até ${dataBR(c.validadeAte)}</span>` : ''}`
  return `<li class="convite"><div><code>${esc(c.email)}</code> <span class="sub">· ${dataHoraCurta(c.criadaEm)}</span>${conexao}</div>${status}${papel}${permissao}${alternar}${redefinir}</li>`
}

export const paginaAdmin = (email: string, convites: Convite[], contasAdmin: ContaResumo[] = [], mensagem?: string, perfil?: Perfil, fixos: string[] = []) =>
  shell('admin', email, 'admin', `<main id="conteudo">${topo('Administração', 'Convites e contas')}${aviso(mensagem)}<div class="grade duas"><div class="cartao c5"><h2>Novo convite</h2><p class="sub">Gera um código de uso único para um cadastro.</p><form method="post" action="/admin/convites"><div class="campo"><label for="nota">Nota (opcional)</label><input id="nota" name="nota" type="text" maxlength="80" placeholder="Ex.: para o João"></div><button class="${BTN}">Gerar convite</button></form></div><div class="pilha c7"><div class="cartao"><h2>Convites</h2>${convites.length ? `<ul class="convites">${convites.map(itemConvite).join('')}</ul>` : vazio('escudo', 'Nenhum convite ainda.')}</div><div class="cartao"><h2>Contas</h2>${contasAdmin.length ? `<ul class="convites">${contasAdmin.map((c) => itemConta(c, c.email !== email && !fixos.includes(c.email))).join('')}</ul>` : vazio('escudo', 'Nenhuma conta cadastrada ainda.')}</div></div></div></main>`, '', perfil)

const AVISOS: Record<Aviso, string> = {
  qr_expirado: 'O QR expirou. Clique em Conectar para gerar outro.',
  sessao_encerrada: 'A sessão foi encerrada no celular. Conecte de novo.',
  sessao_assumida: 'Outra instância assumiu esta sessão do WhatsApp. Conecte de novo.',
  servidor_lotado: 'Servidor lotado no momento. Tente mais tarde.',
  erro: 'Não foi possível conectar. Tente de novo.',
}

export type DadosFragmento = { visao: Visao; conta: Conta; grupos: { id: string; nome: string }[]; qrSvg?: string }

export const passoDe = (v: Visao, c: Conta) => `${v.estado}${v.estado === 'conectado' && c.grupoId ? ':pronto' : ''}${v.codigo ? ':codigo' : ''}`

const CHIPS: Record<Visao['estado'], [string, string]> = {
  desconectado: ['', 'Desconectado'],
  conectando: ['chip-espera', 'Conectando'],
  aguardando_qr: ['chip-espera', 'Aguardando leitura'],
  conectado: ['chip-ok', 'Conectado'],
}
const chip = (estado: Visao['estado']) => `<span class="chip ${CHIPS[estado][0]}"><span class="ponto"></span>${CHIPS[estado][1]}</span>`

const botao = (acao: string, rotulo: string, classe = BTN, icone = '') => `<form method="post" action="${acao}"><button class="${classe}">${icone}${rotulo}</button></form>`

const seletorGrupo = (grupos: DadosFragmento['grupos'], atual?: string) =>
  grupos.length
    ? `<form method="post" action="/painel/grupo"><div class="campo"><label for="grupo">Grupo do WhatsApp</label><select id="grupo" name="grupo" required>${grupos.map((g) => `<option value="${esc(g.id)}"${g.id === atual ? ' selected' : ''}>${esc(g.nome)}</option>`).join('')}</select></div><button class="${BTN}">Usar este grupo</button></form>`
    : '<p class="sub">Nenhum grupo encontrado. Crie um grupo no WhatsApp e recarregue a página.</p>'

const COMANDOS: [string, string][] = [
  ['Lançar despesa', '/d mercado 45,90'],
  ['Lançar receita', '/r plantão 70'],
  ['Movimento de hoje', '/balancete'],
  ['Todos os lançamentos', '/extrato'],
  ['Corrigir o último', '/desfazer'],
  ['Ver todos os comandos', '/ajuda'],
]

// o que muda ao vivo dentro do painel (renderizado também no SSE): um card por etapa
type Situacao = 'atual' | 'feito' | 'travado'
const card = (n: number, titulo: string, sit: Situacao, corpo: string, extra = '') =>
  `<section class="cartao passo ${sit}"${sit === 'atual' ? ' aria-current="step"' : ''}${sit === 'travado' ? ' aria-disabled="true"' : ''}><div class="cabeca"><h2><span class="num">${sit === 'feito' ? ic('check') : n}</span>${titulo}</h2>${extra}</div>${corpo}</section>`

export function fragmentoPainel({ visao: v, conta, grupos, qrSvg }: DadosFragmento): string {
  const conectado = v.estado === 'conectado'
  const pronto = conectado && !!conta.grupoId
  const gid = conta.grupoId ?? ''
  let conectar: string
  if (v.estado === 'desconectado') {
    conectar = `${aviso(v.aviso ? AVISOS[v.aviso] : undefined)}<p class="sub">Você vai vincular este WhatsApp como um aparelho conectado. O bot só responde no grupo que você escolher.</p>${botao('/painel/conectar', 'Conectar WhatsApp', BTN, ic('celular'))}`
  } else if (v.estado === 'conectando') {
    conectar = '<div class="carregando"><span class="giro" aria-hidden="true"></span><span>Aguarde alguns segundos.</span></div>'
  } else if (v.estado === 'aguardando_qr') {
    const pareamento = v.codigo
      ? `<p class="sub">No WhatsApp, abra <b>Aparelhos conectados → Conectar com número de telefone</b> e digite:</p><p class="codigo">${esc(`${v.codigo.slice(0, 4)}-${v.codigo.slice(4)}`)}</p>`
      : `<details><summary>Estou no celular: usar código em vez do QR</summary><form method="post" action="/painel/parear">${campo({ nome: 'telefone', rotulo: 'Seu número com DDI e DDD', tipo: 'tel', extra: 'placeholder="5511999999999" inputmode="numeric" autocomplete="tel"' })}<button class="${BTN_SEC}">Gerar código</button></form></details>`
    conectar = `<ol class="instrucoes"><li>Abra o WhatsApp no celular</li><li>Toque em <b>Aparelhos conectados</b></li><li>Toque em <b>Conectar um aparelho</b> e aponte para o QR</li></ol><div class="qr" role="img" aria-label="QR Code para conectar o WhatsApp">${qrSvg ?? ''}</div>${pareamento}`
  } else {
    conectar = `<p class="pronto">${ic('check')}WhatsApp conectado</p><p class="sub">Este WhatsApp está vinculado ao bot.</p>${botao('/painel/desconectar', 'Desconectar', BTN_SEC)}`
  }
  const grupo = !conectado
    ? '<p class="sub">Conecte o WhatsApp primeiro.</p>'
    : pronto
      ? `<p class="grupo">Grupo: <strong>${esc(conta.grupoNome ?? gid)}</strong></p><details><summary>${ic('troca')}&nbsp;Trocar grupo</summary>${seletorGrupo(grupos, gid)}</details>`
      : `<p class="sub">O bot vai ler e responder só nesse grupo.</p>${seletorGrupo(grupos)}`
  const final = pronto
    ? `<h2 class="pronto">${ic('check')}Tudo pronto</h2><p class="sub">Digite no grupo:</p><ul class="comandos">${COMANDOS.map(([rot, cmd]) => `<li><span class="rot">${rot}</span><code>${cmd}</code></li>`).join('')}</ul>`
    : '<p class="sub">Escolha um grupo para liberar.</p>'
  return card(1, 'Conectar', conectado ? 'feito' : 'atual', conectar, chip(v.estado)) + card(2, 'Grupo', !conectado ? 'travado' : pronto ? 'feito' : 'atual', grupo) + card(3, 'Pronto', pronto ? 'atual' : 'travado', final)
}

// --- perfil ---------------------------------------------------------------

export const ERROS_PERFIL: Record<string, string> = {
  confirmacao: 'A confirmação não confere com a nova senha.',
  senha_atual: 'Senha atual incorreta.',
  senha_curta: 'A nova senha precisa ter ao menos 8 caracteres.',
  limite: 'Muitas tentativas. Aguarde alguns minutos.',
}
export const AVISOS_PERFIL: Record<string, string> = {
  salvo: 'Perfil salvo.',
  senha: 'Senha alterada. Os outros aparelhos foram desconectados.',
  aparelhos: 'Os outros aparelhos foram desconectados.',
}

const NOMES_COR: Record<(typeof AVATAR_CORES)[number], string> = { vermelho: 'Vermelho', laranja: 'Laranja', amarelo: 'Amarelo', verde: 'Verde', azul: 'Azul', roxo: 'Roxo', rosa: 'Rosa', cinza: 'Cinza' }
const NOMES_ICONE: Record<(typeof AVATAR_ICONES)[number], string> = { inicial: 'Inicial', pessoa: 'Pessoa', estrela: 'Estrela', coracao: 'Coração', raio: 'Raio', folha: 'Folha', chama: 'Chama', foguete: 'Foguete' }

const opcaoCor = (c: (typeof AVATAR_CORES)[number], atual: string) =>
  `<label class="op"><input type="radio" name="cor" value="${c}"${c === atual ? ' checked' : ''}><span class="avatar av-${c}" aria-hidden="true"></span><span class="so-leitor">${NOMES_COR[c]}</span></label>`
const opcaoIcone = (i: (typeof AVATAR_ICONES)[number], atual: string) =>
  `<label class="op"><input type="radio" name="icone" value="${i}"${i === atual ? ' checked' : ''}><span class="avatar neutro" aria-hidden="true">${i === 'inicial' ? 'A' : ic(i)}</span><span class="so-leitor">${NOMES_ICONE[i]}</span></label>`

export const paginaPerfil = (conta: Conta, papel: Papel, estado: Visao['estado'], mensagem: { erro?: string; ok?: string } = {}) => {
  const dados = `<dl class="dados"><dt>E-mail</dt><dd>${esc(conta.email)}</dd><dt>Papel</dt><dd>${PAPEIS[papel]}</dd>${conta.criadaEm ? `<dt>Membro desde</dt><dd>${dataHoraCurta(conta.criadaEm)}</dd>` : ''}</dl>`
  const cabeca = `${topo('Perfil', 'Sua conta e preferências')}${aviso(mensagem.erro)}${aviso(mensagem.ok, 'ok')}`
  const corAtual = conta.avatarCor ?? 'vermelho'
  const iconeAtual = conta.avatarIcone ?? 'inicial'
  const identidade = `<section class="cartao c6"><h2>Identidade</h2><form method="post" action="/perfil"><div class="campo"><label for="nome">Nome de exibição</label><input id="nome" name="nome" type="text" maxlength="40" autocomplete="name" placeholder="Como você quer aparecer" value="${esc(conta.nome ?? '')}"></div><fieldset class="opcoes"><legend>Cor do avatar</legend>${AVATAR_CORES.map((c) => opcaoCor(c, corAtual)).join('')}</fieldset><fieldset class="opcoes"><legend>Ícone do avatar</legend>${AVATAR_ICONES.map((i) => opcaoIcone(i, iconeAtual)).join('')}</fieldset><button class="${BTN}">Salvar perfil</button></form></section>`
  const whatsapp = `<section class="cartao"><div class="cabeca"><h2>WhatsApp</h2>${chip(estado)}</div><p class="sub">${conta.grupoNome ? `Grupo: <strong>${esc(conta.grupoNome)}</strong>` : 'Nenhum grupo escolhido.'}</p><p><a href="/painel">Abrir o painel</a></p></section>`
  const seguranca = `<section class="cartao"><h2>Segurança</h2><form method="post" action="/perfil/senha">${campo({ nome: 'atual', rotulo: 'Senha atual', tipo: 'password', extra: 'autocomplete="current-password"' })}${campo({ nome: 'nova', rotulo: 'Nova senha (mínimo 8 caracteres)', tipo: 'password', extra: 'minlength="8" autocomplete="new-password"' })}${campo({ nome: 'confirmacao', rotulo: 'Confirme a nova senha', tipo: 'password', extra: 'minlength="8" autocomplete="new-password"' })}<button class="${BTN}">Trocar senha</button></form><hr style="border:0;border-top:1px solid var(--border-subtle);margin:var(--space-5) 0"><p class="sub">Encerra a sessão em todos os outros aparelhos e navegadores. Esta continua aberta.</p><form method="post" action="/perfil/sair-aparelhos"><button class="${BTN_SEC}">Sair dos outros aparelhos</button></form></section>`
  return shell('perfil', conta.email, papel, `<main id="conteudo">${cabeca}<div class="grade duas">${identidade}<div class="pilha c6"><section class="cartao"><h2>Conta</h2>${dados}</section>${whatsapp}${seguranca}</div></div></main>`, '', perfilDe(conta))
}
