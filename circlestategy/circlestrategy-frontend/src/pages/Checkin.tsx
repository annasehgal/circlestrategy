import React, { useState, useEffect } from "react";
import axios from "../api/axios";

interface Position {
  latitude: number;
  longitude: number;
}

interface CheckIn {
  id: number;
  user: string;
  latitude: number;
  longitude: number;
  timestamp: string;
}

const CheckInMap: React.FC = () => {
  const [position, setPosition] = useState<Position | null>(null);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);

  // const API_URL = "http://localhost:8000/api/checkins/";

  const fetchCheckIns = async () => {
    // const res = await axios.get<CheckIn[]>(API_URL, {
    //   headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    // });
    const res = await axios.get<CheckIn[]>("/checkins/");
    setCheckIns(res.data);
  };

  const checkIn = () => {
    if(!navigator.geolocation){
      alert("Geolocation not supported.");
      return;
    }
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const coords: Position = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setPosition(coords);
        // await axios.post("/checkin/", coords, {
        //   headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        await axios.post("/checkins/", coords);
        // });
        fetchCheckIns();
      });
  };

  useEffect(() => {
    fetchCheckIns();
  }, []);

  return (
    <div>
      <button onClick={checkIn}>Check In</button>

      {position && (
        <div style={{ height: "400px", width: "100%", marginTop: "20px" }}>
          <iframe
            width="100%"
            height="100%"
            frameBorder="0"
            style={{ border: 0 }}
            src={`https://www.google.com/maps?q=${position.latitude},${position.longitude}&hl=es;z=15&output=embed`}
            allowFullScreen
          ></iframe>
        </div>
      )}

      <h3>Recent Check-Ins:</h3>
      <ul>
        {checkIns.map((c) => (
          <li key={c.id}>
            {c.user} @ {c.latitude.toFixed(4)}, {c.longitude.toFixed(4)} -{" "}
            {new Date(c.timestamp).toLocaleTimeString()}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CheckInMap;