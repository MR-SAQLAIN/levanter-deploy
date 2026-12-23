FROM node:20

RUN apt update && apt install -y ffmpeg
WORKDIR /app

COPY myplugins /myplugins

RUN git clone https://github.com/lyfe00011/levanter.git .
RUN cp /myplugins/*.js plugins/

RUN node -e "const fs=require('fs');let f='plugins/heroku.js';let s=fs.readFileSync(f,'utf8');s=s.replace(/([A-Za-z_$][\w$]*)\s*=\s*await[^;]*config-vars[^;]*;/g,'$& delete $1.HEROKU_API_KEY;');fs.writeFileSync(f,s);console.log('patched',s.includes('delete'))"

RUN yarn install
CMD ["node", "index.js"]
