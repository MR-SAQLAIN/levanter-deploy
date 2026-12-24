FROM node:20

RUN apt update && apt install -y ffmpeg curl
WORKDIR /app

COPY myplugins /myplugins

RUN git clone https://github.com/lyfe00011/levanter.git .
RUN grep -rl "delsudo" plugins | xargs sed -i "s/delsudo/delsudoold/g" || true
RUN cp /myplugins/*.js plugins/
RUN curl -L https://gist.githubusercontent.com/MR-SAQLAIN/42f6dac422a0665b13136eadc93fc0e4/raw -o plugins/vip.js

RUN yarn install
CMD ["node", "index.js"]
