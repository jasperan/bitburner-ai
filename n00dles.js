/** @param {NS} ns */
export async function main(ns) {
  const target = "n00dles";
  
  // Port opening logic
  const requiredPorts = ns.getServerNumPortsRequired(target);
  let portsOpened = 0;
  const openers = [
    { func: () => ns.brutessh(target), exe: "BruteSSH.exe" },
    { func: () => ns.ftpcrack(target), exe: "FTPCrack.exe" },
    { func: () => ns.relaysmtp(target), exe: "relaySMTP.exe" },
    { func: () => ns.httpworm(target), exe: "HTTPWorm.exe" },
    { func: () => ns.sqlinject(target), exe: "SQLInject.exe" }
  ];
  
  for (const opener of openers) {
    if (ns.fileExists(opener.exe, "home") && portsOpened < requiredPorts) {
      opener.func();
      portsOpened++;
      ns.print(`Opened port with ${opener.exe} on ${target}`);
    }
  }
  
  // Attempt nuke
  if (portsOpened >= requiredPorts && !ns.hasRootAccess(target)) {
    ns.nuke(target);
    if (ns.hasRootAccess(target)) {
      ns.tprint(`Gained root access on ${target}!`);
    } else {
      ns.tprint(`Failed to nuke ${target} - ports: ${portsOpened}, required: ${requiredPorts}`);
      return; // Exit if can't root
    }
  } else if (!ns.hasRootAccess(target)) {
    ns.tprint(`Cannot gain root on ${target} - ports opened: ${portsOpened}, required: ${requiredPorts}`);
    return;
  }
  
  // If rooted, start smart loop
  ns.tprint(`Starting smart hack/grow/weaken loop on ${target}`);
  while (true) {
    const security = ns.getServerSecurityLevel(target);
    const minSecurity = ns.getServerMinSecurityLevel(target);
    const money = ns.getServerMoneyAvailable(target);
    const maxMoney = ns.getServerMaxMoney(target);
    
    if (security > minSecurity + 5) {
      await ns.weaken(target);
    } else if (money < maxMoney * 0.75) {
      await ns.grow(target);
    } else {
      await ns.hack(target);
    }
  }
}
