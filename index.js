const express = require("express");
const http = require("http");
const socketio = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = socketio(server);

app.use(express.static("public"));

const hostSockets = {};

io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    // Host registers
    socket.on("host", (data) => {
        // Use provided ID or generate one
        const hostId = (data && data.id) ? data.id : `Host-${socket.id.substring(0, 4)}`;
        socket.hostId = hostId;
        hostSockets[hostId] = socket;
        console.log("Host connected:", hostId);
        
        // Notify all viewers of updated host list
        io.emit("hosts_update", Object.keys(hostSockets));
    });

    // Viewer joins index page to see hosts
    socket.on("viewer", () => {
        socket.emit("hosts_update", Object.keys(hostSockets));
    });

    // Viewer selects a specific host to watch
    socket.on("watch_host", (hostId) => {
        // Leave any previous host rooms
        Array.from(socket.rooms).forEach(room => {
            if (room.startsWith("host_")) socket.leave(room);
        });
        
        if (hostSockets[hostId]) {
            socket.join(`host_${hostId}`);
            socket.currentHostId = hostId;
            console.log(`Viewer ${socket.id} started watching ${hostId}`);
        }
    });

    // Send screen to specific viewers
    socket.on("screen_share", (data) => {
        if (socket.hostId) {
            // Broadcast only to viewers in this host's room
            socket.to(`host_${socket.hostId}`).emit("screen_share", data);
        }
    });

    // Mouse control from viewer to specific host
    socket.on("remote_control", (data) => {
        const targetHostId = socket.currentHostId;
        if (targetHostId && hostSockets[targetHostId]) {
            hostSockets[targetHostId].emit("remote_control", data);
        }
    });

    // Cleanup when someone disconnects
    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
        if (socket.hostId && hostSockets[socket.hostId]) {
            delete hostSockets[socket.hostId];
            io.emit("hosts_update", Object.keys(hostSockets));
        }
    });
});

server.listen(3005, "0.0.0.0", () => {
    console.log("Server running on http://0.0.0.0:3005");
});