// Abre um servidor numa porta livre entre 3100 e 3199, sempre em 127.0.0.1.
export async function abre(srv, de = 3100, ate = 3199) {
  const comeco = de + (process.pid % (ate - de + 1));
  for (let i = 0; i <= ate - de; i++) {
    const porta = de + (comeco - de + i) % (ate - de + 1);
    const livre = await new Promise(ok => {
      const erro = () => { srv.off('listening', certo); ok(false); }, certo = () => { srv.off('error', erro); ok(true); };
      srv.once('error', erro); srv.once('listening', certo); srv.listen(porta, '127.0.0.1');
    });
    if (livre) return porta;
  }
  throw new Error('nenhuma porta livre entre ' + de + ' e ' + ate);
}
