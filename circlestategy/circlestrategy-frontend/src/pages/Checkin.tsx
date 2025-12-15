import React, { useState, useEffect } from "react";
import axios from "axios";
// refecnece : https://axios-http.com/docs/intro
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
  const API_URL = "/api/checkins/";
  const fetchCheckIns = async () => {
    const res = await axios.get<CheckIn[]>(API_URL, {
      headers: { Authorization: `Bearer ${localStorage.getItem("access")}` },
    });
    setCheckIns(res.data);
  };
// refenrence: https://developers.google.com/maps/documentation/geolocation/overview
// reference: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API
  const checkIn = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const coords: Position = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setPosition(coords);

        await axios.post(API_URL, coords, {
          headers: { Authorization: `Bearer ${localStorage.getItem("access")}` },
        });
        fetchCheckIns();
      });
    } else {
      alert("Geolocation not supported.");
    }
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