// Um calculo por vez na placa de video, de quem quer que seja. Quem chega depois espera, e entra assim que o da frente acabar.
// A trava e um cano do Windows com nome fixo: so um processo consegue abrir, e ele some sozinho quando o processo acaba ou morre.
import net from 'node:net';
const CANO = '\\\\.\\pipe\\uc-imagens';

const abre = quem => new Promise((ok, erro) => {
  const srv = net.createServer(c => { c.on('error', () => {}); c.unref(); c.write(quem); });
  srv.on('error', e => e.code === 'EADDRINUSE' ? ok(false) : erro(e));
  srv.listen(CANO, () => { srv.unref(); ok(true); });
});
// fica ligado a quem esta la dentro: quando ele sai, a ligacao cai
const espera = () => new Promise(ok => {
  net.connect(CANO).once('data', d => console.log(`esperando a vez. Na frente: ${d}`)).on('error', () => {}).on('close', ok);
});
export async function pegaAVez(oQue) { while (!await abre(`${oQue} (processo ${process.pid})`)) await espera(); }
