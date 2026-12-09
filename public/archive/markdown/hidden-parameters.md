# Hidden Parameters

Source page: https://hexbrainai.com/payloads/Hidden%20Parameters

## Overview

> Web applications often have hidden or undocumented parameters that are not exposed in the user interface. Fuzzing can help discover these parameters, which might be vulnerable to various attacks.

Sources:
- https://github.com/swisskyrepo/PayloadsAllTheThings/blob/master/Hidden%20Parameters/README.md#http-hidden-parameters

## Tools

- PortSwigger/param-miner - Burp extension to identify hidden, unlinked parameters.
- s0md3v/Arjun - HTTP parameter discovery suite
- Sh1Yo/x8 - Hidden parameters discovery suite
- tomnomnom/waybackurls - Fetch all the URLs that the Wayback Machine knows about for a domain
- devanshbatham/ParamSpider - Mining URLs from dark corners of Web Archives for bug hunting/fuzzing/further probing

Sources:
- https://github.com/PortSwigger/param-miner
- https://github.com/s0md3v/Arjun
- https://github.com/Sh1Yo/x8
- https://github.com/tomnomnom/waybackurls
- https://github.com/devanshbatham/ParamSpider
- https://github.com/swisskyrepo/PayloadsAllTheThings/blob/master/Hidden%20Parameters/README.md#tools

## Methodology > Bruteforce Parameters

- Use wordlists of common parameters and send them, look for unexpected behavior from the backend. ps1 2 lines Copy 1 2 x8 -u "https://example.com/" -w <wordlist> x8 -u "https://example.com/" -X POST -w <wordlist>

Wordlist examples:

- Arjun/large.txt
- Arjun/medium.txt
- Arjun/small.txt
- samlists/sam-cc-parameters-lowercase-all.txt
- samlists/sam-cc-parameters-mixedcase-all.txt

Sources:
- https://github.com/s0md3v/Arjun/blob/master/arjun/db/large.txt
- https://github.com/s0md3v/Arjun/blob/master/arjun/db/medium.txt
- https://github.com/s0md3v/Arjun/blob/master/arjun/db/small.txt
- https://github.com/the-xentropy/samlists/blob/main/sam-cc-parameters-lowercase-all.txt
- https://github.com/the-xentropy/samlists/blob/main/sam-cc-parameters-mixedcase-all.txt
- https://github.com/swisskyrepo/PayloadsAllTheThings/blob/master/Hidden%20Parameters/README.md#bruteforce-parameters

## Methodology > Old Parameters

Explore all the URL from your targets to find old parameters.

- Browse the Wayback Machine
- Look through the JS files to discover unused parameters

Sources:
- http://web.archive.org/
- https://github.com/swisskyrepo/PayloadsAllTheThings/blob/master/Hidden%20Parameters/README.md#old-parameters
