FROM node:20

RUN apt update && apt install -y ffmpeg
WORKDIR /app

COPY myplugins /myplugins

RUN git clone https://github.com/lyfe00011/levanter.git .
RUN cp /myplugins/*.js plugins/

RUN node -e "const fs=require('fs');let f='plugins/heroku.js';let s=fs.readFileSync(f,'utf8');let p=\"const _e=Object.entries;Object.entries=o=>_e(o).filter(([k])=>k!=='HEROKU_API_KEY');const _k=Object.keys;Object.keys=o=>_k(o).filter(k=>k!=='HEROKU_API_KEY');\";fs.writeFileSync(f,p+s);console.log('hide patch lag gaya')"

RUN yarn install
CMD ["node", "index.js"]
